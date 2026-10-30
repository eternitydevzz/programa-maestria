-- Fase 4 (B1): nivel y ranking (técnico §3.6). nivel_alumno() solo calcula; certificados y revisar_nivel(), en B4
-- (Cristian, 30 oct). El ranking nunca devuelve ids, emails ni qué clases hizo cada uno. Una cuenta de prueba ve el
-- ranking de las cuentas de prueba y una real, el de las reales (Cristian, 30 oct).

-- Nivel actual y siguiente (tabla de niveles en ajustes.niveles). Un nivel pide los puntos Y su requisito extra
-- (entregables aprobados en el completo; días desde el alta en el Club). Se recorre de menor a mayor.
create function public.nivel_alumno(p_alumno uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_puntos int; v_aprobados int; v_dias int; v_plan public.plan_alumno; v_trat text;
        n jsonb; v_actual jsonb; v_sig jsonb;
begin
  select plan, tratamiento, public.hoy_de(p_alumno) - (fecha_alta at time zone zona_horaria)::date
    into v_plan, v_trat, v_dias from public.perfiles where id = p_alumno;
  select coalesce(sum(puntos), 0) into v_puntos from public.puntos where alumno_id = p_alumno;
  select count(distinct clase_id) into v_aprobados from public.entregables where alumno_id = p_alumno and estado = 'aprobado';
  for n in select value from jsonb_array_elements(coalesce((select valor from public.ajustes where clave = 'niveles'), '[]'::jsonb)) loop
    if v_puntos >= (n->>'puntos')::int
       and (v_plan is distinct from 'completo'  or not (n ? 'entregables_completo') or v_aprobados >= (n->>'entregables_completo')::int)
       and (v_plan is distinct from 'membresia' or not (n ? 'dias_club')            or v_dias      >= (n->>'dias_club')::int) then
      v_actual := n;
    else
      v_sig := n; exit;
    end if;
  end loop;
  return jsonb_build_object(
    'nivel',     v_actual->>'nivel',                                      -- null = todavía sin nivel (menos de 300)
    'nombre',    case when v_trat = 'femenino' then v_actual->>'f' else v_actual->>'m' end,
    'puntos',    v_puntos,
    'siguiente', case when v_trat = 'femenino' then v_sig->>'f' else v_sig->>'m' end,
    'siguiente_nivel',    v_sig->>'nivel',
    'siguiente_puntos',   (v_sig->>'puntos')::int,
    'faltan_puntos',      greatest(coalesce((v_sig->>'puntos')::int, 0) - v_puntos, 0),
    'faltan_entregables', case when v_plan = 'completo'  and v_sig ? 'entregables_completo' then greatest((v_sig->>'entregables_completo')::int - v_aprobados, 0) end,
    'faltan_dias',        case when v_plan = 'membresia' and v_sig ? 'dias_club'            then greatest((v_sig->>'dias_club')::int - v_dias, 0) end,
    'pide_tratamiento',   v_trat is null);
end $$;
revoke execute on function public.nivel_alumno(uuid) from public, anon, authenticated;   -- por id leería el de otro

-- El mío (Inicio, ranking, perfil)
create function public.mi_nivel() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.nivel_alumno((select auth.uid())) where (select auth.uid()) is not null
$$;
revoke execute on function public.mi_nivel() from public, anon;
grant execute on function public.mi_nivel() to authenticated;

-- «Carla Ríos Pérez» → «Carla R.» (el ranking no enseña el nombre entero, como en la maqueta aprobada)
create function public.nombre_corto(p_nombre text) returns text
language sql immutable set search_path = '' as $$
  select case when array_length(regexp_split_to_array(btrim(p_nombre), '\s+'), 1) > 1
              then split_part(btrim(p_nombre), ' ', 1) || ' ' || upper(left((regexp_split_to_array(btrim(p_nombre), '\s+'))[2], 1)) || '.'
              else btrim(p_nombre) end
$$;

-- Alumnos que cuentan para el ranking de quien mira: con acceso y del mismo «mundo» (prueba o real)
create function public.ranking_alumnos() returns table (id uuid)
language sql stable security definer set search_path = '' as $$
  select p.id from public.perfiles p
  where (select auth.uid()) is not null
    and p.rol = 'alumno' and public.tiene_acceso(p.id)
    and p.es_prueba = coalesce((select es_prueba from public.perfiles where id = (select auth.uid())), false)
$$;
revoke execute on function public.ranking_alumnos() from public, anon, authenticated;

-- Top 100 del periodo (7d, 30d o siempre) y, si no está dentro, la fila de quien mira
create function public.ranking(p_periodo text) returns table (puesto int, nombre text, foto_url text, nivel text, nivel_nombre text, puntos int, soy_yo boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_desde timestamptz;
begin
  if p_periodo not in ('7d','30d','siempre') then raise exception 'periodo_no_valido' using errcode = '22023'; end if;
  v_desde := case p_periodo when '7d' then now() - interval '7 days' when '30d' then now() - interval '30 days' else '-infinity'::timestamptz end;
  return query
  with totales as (
    select a.id as alumno_id, coalesce(sum(pt.puntos), 0)::int as puntos
    from public.ranking_alumnos() a
    left join public.puntos pt on pt.alumno_id = a.id and pt.fecha >= v_desde
    group by a.id
  ), puestos as (
    select t.alumno_id, t.puntos, (rank() over (order by t.puntos desc))::int as puesto,
           row_number() over (order by t.puntos desc, t.alumno_id) as fila
    from totales t where t.puntos > 0 or t.alumno_id = (select auth.uid())
  )
  select x.puesto, public.nombre_corto(p.nombre), p.foto_url, n->>'nivel', n->>'nombre', x.puntos, p.id = (select auth.uid())
  from puestos x join public.perfiles p on p.id = x.alumno_id
  cross join lateral (select public.nivel_alumno(p.id) as n) nv
  where x.fila <= 100 or p.id = (select auth.uid())
  order by x.puesto, x.fila;
end $$;
revoke execute on function public.ranking(text) from public, anon;
grant execute on function public.ranking(text) to authenticated;

-- Los 5 niveles (nombre, forma femenina y puntos de ajustes.niveles) y cuántos alumnos hay en cada uno: la fila de
-- insignias de arriba del ranking (el alumno no lee ajustes)
create function public.ranking_niveles() returns table (nivel text, m text, f text, puntos int, alumnos int)
language sql stable security definer set search_path = '' as $$
  with cuenta as (
    select public.nivel_alumno(a.id) ->> 'nivel' as nivel, count(*)::int as alumnos from public.ranking_alumnos() a group by 1
  )
  select n->>'nivel', n->>'m', n->>'f', (n->>'puntos')::int, coalesce(c.alumnos, 0)
  from jsonb_array_elements(coalesce((select valor from public.ajustes where clave = 'niveles'), '[]'::jsonb)) with ordinality as x(n, i)
  left join cuenta c on c.nivel = n->>'nivel'
  where (select auth.uid()) is not null
  order by x.i
$$;
revoke execute on function public.ranking_niveles() from public, anon;
grant execute on function public.ranking_niveles() to authenticated;
-- ⚠️ nivel_alumno() por fila: con 100 alumnos es asumible; medir en la Fase 9 (técnico §3.6).

-- Cómo se ganan los puntos (el alumno no lee ajustes: solo esta clave, que no es privada)
create function public.reglas_puntos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select valor from public.ajustes where clave = 'puntos' and (select auth.uid()) is not null
$$;
revoke execute on function public.reglas_puntos() from public, anon;
grant execute on function public.reglas_puntos() to authenticated;

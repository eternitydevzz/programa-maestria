-- Fase 5 (B2): lecturas del panel en una sola consulta cada una (plan §8.1 y §8.3). security definer con el rol comprobado
-- al empezar; quien mira solo ve su «mundo»: una cuenta de prueba ve las de prueba y una real, las reales (como el ranking).
-- El dinero (MRR, cancelaciones programadas) se calcula en src/lib/panel/negocio.ts con las suscripciones (RLS: admin).

-- Alumnos del mismo mundo que quien mira
create function public.panel_mundo() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select es_prueba from public.perfiles where id = (select auth.uid())), false)
$$;
revoke execute on function public.panel_mundo() from public, anon, authenticated;

-- % de avance de un alumno: clases hechas / clases publicadas de su plan en los módulos que tiene abiertos
create function public.avance_alumno(p_alumno uuid) returns int
language sql stable security definer set search_path = '' as $$
  with abiertas as (
    select c.id from public.clases c join public.perfiles p on p.id = p_alumno
    where c.estado = 'publicada' and (p.plan = 'completo' or not c.solo_completo) and public.modulo_abierto(p_alumno, c.modulo_id)
  )
  select case when count(*) = 0 then 0
              else round(100.0 * count(*) filter (where exists (select 1 from public.progreso g where g.alumno_id = p_alumno and g.clase_id = a.id)) / count(*))::int end
  from abiertas a
$$;
revoke execute on function public.avance_alumno(uuid) from public, anon, authenticated;

-- Panel → Alumnos (admin y revisor): una fila por persona del mismo mundo (alumnos y equipo)
create function public.panel_alumnos() returns table (
  id uuid, nombre text, email text, foto_url text, rol text, plan text, origen text, estado text, fecha_alta timestamptz,
  acceso_hasta timestamptz, acceso_gratis boolean, ultimo_acceso timestamptz, email_rebota boolean, semana int, avance int,
  puntos int, nivel text, tiene_acceso boolean, borrado_pedido boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.mi_rol()::text, '') not in ('admin','revisor') then raise exception 'sin_permiso' using errcode = '42501'; end if;
  return query
  select p.id, p.nombre, p.email, p.foto_url, p.rol::text, p.plan::text, p.origen::text, p.estado::text, p.fecha_alta,
         p.acceso_hasta, p.acceso_gratis, p.ultimo_acceso, p.email_rebota,
         case when p.rol = 'alumno' then public.semana_del_alumno(p.id) end,
         case when p.rol = 'alumno' then public.avance_alumno(p.id) end,
         coalesce((select sum(x.puntos) from public.puntos x where x.alumno_id = p.id), 0)::int,
         case when p.rol = 'alumno' then public.nivel_alumno(p.id) ->> 'nombre' end,
         public.tiene_acceso(p.id),
         exists (select 1 from public.borrados_pedidos b where b.alumno_id = p.id and b.estado = 'pendiente')
  from public.perfiles p
  where p.es_prueba = public.panel_mundo()
  order by p.creado_en desc;
end $$;
revoke execute on function public.panel_alumnos() from public, anon;
grant execute on function public.panel_alumnos() to authenticated;

-- Panel → Resumen (solo admin): las cifras que no son dinero
create function public.panel_resumen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mundo boolean := public.panel_mundo(); v_mes timestamptz := date_trunc('month', now() at time zone 'America/New_York') at time zone 'America/New_York';
        r jsonb;
begin
  if not public.es_admin() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  with al as (
    select p.*, public.tiene_acceso(p.id) as acceso from public.perfiles p where p.rol = 'alumno' and p.es_prueba = v_mundo
  )
  select jsonb_build_object(
    'altas_mes',          (select count(*) from al where fecha_alta >= v_mes),
    'bajas_mes',          (select count(*) from public.suscripciones s join al on al.id = s.alumno_id where s.estado = 'canceled' and s.actualizado_en >= v_mes),
    'con_acceso',         (select count(*) from al where acceso),
    'con_acceso_gratis',  (select count(*) from al where acceso and acceso_gratis),
    'club',               (select count(*) from al where acceso and plan = 'membresia'),
    'completo',           (select count(*) from al where acceso and plan = 'completo'),
    'activos_7',          (select count(*) from al where acceso and ultimo_acceso >= now() - interval '7 days'),
    'activos_30',         (select count(*) from al where acceso and ultimo_acceso >= now() - interval '30 days'),
    'avance_medio',       (select coalesce(round(avg(public.avance_alumno(id))), 0) from al where acceso),
    'pagos_fallidos',     (select count(*) from al where estado = 'aviso_impago'),
    'terminan_30',        (select count(*) from al where plan = 'completo' and not via_club and acceso_hasta between now() and now() + interval '30 days'),
    'solicitudes',        (select count(*) from public.solicitudes where estado = 'pendiente' and es_prueba = v_mundo),
    'solicitud_vieja',    (select min(creado_en) from public.solicitudes where estado = 'pendiente' and es_prueba = v_mundo),
    'entregables',        (select count(*) from public.entregables e join al on al.id = e.alumno_id where e.estado = 'enviado'),
    'entregables_alumnos',(select count(distinct e.alumno_id) from public.entregables e join al on al.id = e.alumno_id where e.estado = 'enviado'),
    'maestro_total',      (select count(*) from public.preguntas_maestro q join al on al.id = q.alumno_id where q.fecha >= now() - interval '30 days'),
    'maestro_sin_ia',     (select count(*) from public.preguntas_maestro q join al on al.id = q.alumno_id where q.fecha >= now() - interval '30 days' and q.fuente = 'texto'),
    'gasto_ia_mes',       (select coalesce(sum(coste), 0) from public.generaciones_ia where fecha >= v_mes),
    'borrados',           (select count(*) from public.borrados_pedidos b join al on al.id = b.alumno_id where b.estado = 'pendiente')
  ) into r;
  return r;
end $$;
revoke execute on function public.panel_resumen() from public, anon;
grant execute on function public.panel_resumen() to authenticated;

-- «¿Dónde se atascan?»: % medio de cada módulo entre los alumnos con acceso que lo tienen abierto (solo admin)
create function public.panel_avance_modulos() returns table (codigo text, titulo text, avance int, alumnos int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  return query
  with al as (select p.id, p.plan from public.perfiles p where p.rol = 'alumno' and p.es_prueba = public.panel_mundo() and public.tiene_acceso(p.id)),
  pares as (
    select m.id as modulo_id, m.codigo, m.titulo, m.orden, al.id as alumno_id,
           (select count(*) from public.clases c where c.modulo_id = m.id and c.estado = 'publicada' and (al.plan = 'completo' or not c.solo_completo)) as total,
           (select count(*) from public.progreso g join public.clases c on c.id = g.clase_id where g.alumno_id = al.id and c.modulo_id = m.id) as hechas
    from public.modulos m cross join al
    where m.estado = 'publicada' and not m.es_bonus and public.modulo_abierto(al.id, m.id)
  )
  select x.codigo, x.titulo, coalesce(round(avg(case when x.total > 0 then 100.0 * x.hechas / x.total end)), 0)::int, count(*)::int
  from pares x where x.total > 0
  group by x.codigo, x.titulo, x.orden order by x.orden;
end $$;
revoke execute on function public.panel_avance_modulos() from public, anon;
grant execute on function public.panel_avance_modulos() to authenticated;

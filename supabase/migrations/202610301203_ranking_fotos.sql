-- Ranking: fotos rotas (31 oct). foto_url es una ruta del bucket privado fotos-perfil y el servidor la firma (1 h) antes de
-- pintarla. Como el ranking no devuelve ids, aquí solo sale la ruta si está en la carpeta del propio alumno (foto_url lo
-- escribe el alumno: así no puede apuntar a la foto de otro; mismo control que src/lib/foto-perfil.ts). Mismos permisos.
CREATE OR REPLACE FUNCTION public.ranking(p_periodo text)
 RETURNS TABLE(puesto integer, nombre text, foto_url text, nivel text, nivel_nombre text, puntos integer, soy_yo boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  select x.puesto, public.nombre_corto(p.nombre),
         case when p.foto_url like p.id::text || '/%' then p.foto_url end, n->>'nivel', n->>'nombre', x.puntos, p.id = (select auth.uid())
  from puestos x join public.perfiles p on p.id = x.alumno_id
  cross join lateral (select public.nivel_alumno(p.id) as n) nv
  where x.fila <= 100 or p.id = (select auth.uid())
  order by x.puesto, x.fila;
end $function$;

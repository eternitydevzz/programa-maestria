-- Inicio iba lento (Cristian, 3 dic: «toda la app va lenta»). mis_clases_nuevas() llamaba a clase_visible() una vez por
-- CLASE (238), y cada una volvía a mirar tiene_acceso() y modulo_abierto(): 256 ms para devolver 0 filas (EXPLAIN
-- ANALYZE en producción, 9.035 bloques). Ahora tiene_acceso() una vez y modulo_abierto() una vez por MÓDULO (materialized:
-- que el planificador no lo vuelva a meter dentro del join de clases). Misma regla que clase_visible(): publicada, módulo
-- abierto y solo_completo solo para el completo. Mismo resultado comprobado en todos los perfiles antes de aplicar.
create or replace function public.mis_clases_nuevas()
returns table(codigo text, slug text, num text, titulo text, portada text, publicada_en timestamptz)
language sql stable security definer set search_path = '' as $$
  with yo as (
    select p.id, p.plan, (p.fecha_alta at time zone p.zona_horaria)::date as alta, public.hoy_de(p.id) as hoy
    from public.perfiles p where p.id = (select auth.uid()) and public.tiene_acceso(p.id)
  ), desde as (
    select coalesce((select (valor #>> '{}')::timestamptz from public.ajustes where clave = 'clases_nuevas_desde'), 'infinity'::timestamptz) as t
  ), abiertos as materialized (
    select m.* from yo join public.modulos m on not m.es_bonus where public.modulo_abierto(yo.id, m.id)
  ), candidatas as (
    select m.codigo, m.slug, c.num, c.titulo, m.portada, c.publicada_en, m.orden as m_orden, c.orden as c_orden,
           coalesce(m.desbloqueo_fecha, yo.alta + ((case when yo.plan = 'membresia' then m.drip_membresia_semana else m.drip_completo_semana end) - 1) * 7) as abre,
           yo.alta, yo.hoy
    from yo join abiertos m on true
    join public.clases c on c.modulo_id = m.id
    where c.estado = 'publicada' and (not c.solo_completo or yo.plan = 'completo')
  )
  select codigo, slug, num, titulo, portada, publicada_en
  from candidatas, desde
  where (abre > alta and abre > hoy - 7)
     or (publicada_en > now() - interval '7 days' and publicada_en >= desde.t)
  order by greatest(abre::timestamp, publicada_en at time zone 'UTC') desc, m_orden, c_orden
  limit 5
$$;

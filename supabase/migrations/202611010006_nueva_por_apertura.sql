-- «Nueva clase» de Inicio (Cristian, 1 nov): sale la semana en que a ESE alumno se le abre un módulo semanal (los del
-- día del alta no, como el aviso del drip), y también las clases que se publiquen desde ajustes.clases_nuevas_desde
-- (3 nov: lo que se sube el día del lanzamiento no cuenta como nuevo). Antes: toda clase publicada en los últimos 7
-- días. Misma firma; solo cambia la función y añade el ajuste.
insert into public.ajustes (clave, valor) values ('clases_nuevas_desde', '"2026-11-03T00:00:00-05:00"'::jsonb)
on conflict (clave) do nothing;

create or replace function public.mis_clases_nuevas() returns table (codigo text, slug text, num text, titulo text, portada text, publicada_en timestamptz)
language sql stable security definer set search_path = '' as $$
  with yo as (
    select p.id, p.plan, (p.fecha_alta at time zone p.zona_horaria)::date as alta, public.hoy_de(p.id) as hoy
    from public.perfiles p where p.id = (select auth.uid())
  ), desde as (
    select coalesce((select (valor #>> '{}')::timestamptz from public.ajustes where clave = 'clases_nuevas_desde'), 'infinity'::timestamptz) as t
  ), candidatas as (
    select m.codigo, m.slug, c.num, c.titulo, m.portada, c.publicada_en, m.orden as m_orden, c.orden as c_orden,
           coalesce(m.desbloqueo_fecha, yo.alta + ((case when yo.plan = 'membresia' then m.drip_membresia_semana else m.drip_completo_semana end) - 1) * 7) as abre,
           yo.alta, yo.hoy
    from yo join public.modulos m on not m.es_bonus
    join public.clases c on c.modulo_id = m.id
    where public.clase_visible(yo.id, c.id)
  )
  select codigo, slug, num, titulo, portada, publicada_en
  from candidatas, desde
  where (abre > alta and abre > hoy - 7)
     or (publicada_en > now() - interval '7 days' and publicada_en >= desde.t)
  order by greatest(abre::timestamp, publicada_en at time zone 'UTC') desc, m_orden, c_orden
  limit 5
$$;
revoke execute on function public.mis_clases_nuevas() from public, anon;
grant execute on function public.mis_clases_nuevas() to authenticated;

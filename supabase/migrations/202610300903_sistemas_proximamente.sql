-- Sistemas en borrador como tarjetas «Próximamente» del listado (maquetas/sistemas.html; decisión del director, 31 oct):
-- el alumno no lee los borradores (RLS), así que solo se le da el nombre y el orden, nunca la guía ni el repo
create function public.sistemas_proximamente() returns table (slug text, titulo text, orden int)
language sql stable security definer set search_path = '' as $$
  select s.slug, s.titulo, s.orden from public.sistemas s
  where s.estado = 'borrador' and (public.es_equipo() or public.tiene_extra('sistemas'))
  order by s.orden
$$;
revoke execute on function public.sistemas_proximamente() from public, anon;
grant execute on function public.sistemas_proximamente() to authenticated;

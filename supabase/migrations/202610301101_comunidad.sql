-- Cierre del alumno (31 oct): la Comunidad deja los datos de ejemplo y enlaza a la comunidad de verdad. El enlace lo pone el
-- admin en ajustes.comunidad_enlace (null = «Muy pronto»). Solo añade datos.

insert into public.ajustes (clave, valor) values ('comunidad_enlace', 'null'::jsonb)
on conflict (clave) do nothing;

-- El alumno no lee ajustes: solo esta clave y solo con acceso (los dos planes) o del equipo
create function public.comunidad_enlace() returns text
language sql stable security definer set search_path = '' as $$
  select valor #>> '{}' from public.ajustes
  where clave = 'comunidad_enlace' and (public.es_equipo() or public.tiene_acceso((select auth.uid())))
$$;
revoke execute on function public.comunidad_enlace() from public, anon;
grant execute on function public.comunidad_enlace() to authenticated;

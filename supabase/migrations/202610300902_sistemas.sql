-- Fase 7 (B3): los 9 Sistemas (Cristian, 30 oct). Ads Dashboard y Lead Tracking entran en borrador y sin guía (no salen
-- al alumno): su guía y su ZIP se copian de system en la Fase C, con los repos (Cristian, 31 oct). Se unen a sus clases
-- de Maestria Systems (M20 · 08 y 09). Los enlaces de los repos de hoy, en ajustes.repos_url hasta la organización (Fase C).
-- Solo añade datos.

insert into public.sistemas (slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, repo_nombre, guia, orden, estado)
values
  ('ads-dashboard', 'Ads Dashboard', 'Panel para seguir las campañas de anuncios de tus clientes en un solo sitio. Guía y código: llegan desde system en la Fase C.',
   'Intermedio', 'Web', '—', '{}', 'ads-dashboard', '{}'::jsonb, 8, 'borrador'),
  ('lead-tracking', 'Lead Tracking', 'Seguimiento de leads de principio a fin para saber de qué anuncio sale cada venta. Guía y código: llegan desde system en la Fase C.',
   'Intermedio', 'Web', '—', '{}', 'lead-tracking', '{}'::jsonb, 9, 'borrador')
on conflict (slug) do nothing;

update public.clases c set sistema_id = s.id
from public.sistemas s, public.modulos m
where m.id = c.modulo_id and m.codigo = 'M20' and c.sistema_id is null
  and ((c.num = '08' and s.slug = 'ads-dashboard') or (c.num = '09' and s.slug = 'lead-tracking'));

insert into public.ajustes (clave, valor) values
  ('repos_url', '{"dashboard-ventas":"https://github.com/eternitydevzz/Dashboard-de-ventas","jarvis-os":"https://github.com/eternitydevzz/jarvis-os","web-creator-360":"https://github.com/eternitydevzz/web-creator-360","autoguiones-pro":"https://github.com/jsegomeez-collab/news-ai-dashboard","crea-tu-agencia":"https://github.com/eternitydevzz/creatuagencia-maestria","carrusel-creator-pro":"https://github.com/eternitydevzz/carrusel-creator-pro","crear-videos":"https://github.com/eternitydevzz/crear-videos-3-0"}'::jsonb)
on conflict (clave) do nothing;

-- El alumno del completo lee el enlace de su repo (ajustes es solo del equipo): solo esta clave y solo con acceso a Sistemas
create function public.enlaces_repos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select valor from public.ajustes where clave = 'repos_url' and (public.es_equipo() or public.tiene_extra('sistemas'))
$$;
revoke execute on function public.enlaces_repos() from public, anon;
grant execute on function public.enlaces_repos() to authenticated;

-- El día de los directos (Calendario lo enseña a todo el completo): el alumno no lee ajustes
create function public.ajustes_directos() returns jsonb
language sql stable security definer set search_path = '' as $$
  select valor - 'enlace_sala' from public.ajustes where clave = 'directos' and (public.es_equipo() or public.tiene_extra('directos'))
$$;
revoke execute on function public.ajustes_directos() from public, anon;
grant execute on function public.ajustes_directos() to authenticated;

-- Fase 8 (C1): la tabla de niveles con sus requisitos (ajustes.niveles) para el alumno con sesión. ajustes solo lo lee el
-- equipo (0002) y ranking_niveles() no trae los requisitos extra, que el Perfil enseña en los certificados que faltan.
create function public.tabla_niveles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select valor from public.ajustes where clave = 'niveles'), '[]'::jsonb) where (select auth.uid()) is not null
$$;
revoke execute on function public.tabla_niveles() from public, anon;
grant execute on function public.tabla_niveles() to authenticated;

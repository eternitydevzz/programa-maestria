-- Módulo en «Próximamente» (Cristian, 2 nov): se ve su tarjeta, pero no se abre aunque tenga clases ni le toque por drip.
-- Solo añade una columna y una condición a modulo_abierto (misma firma: sus permisos no cambian), así que tampoco se
-- puede entrar a sus clases por la URL ni por la API (clase_visible y veo_clase la usan), ni cuenta como «abierto» en el
-- drip, el panel, Maestro o los tests.
alter table public.modulos add column proximamente boolean not null default false;

create or replace function public.modulo_abierto(p_alumno uuid, p_modulo uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.modulos m join public.perfiles p on p.id = p_alumno
    where m.id = p_modulo and m.estado = 'publicada' and not m.oculto and not m.proximamente
      and ((p.plan = 'membresia' and m.en_membresia) or (p.plan = 'completo' and m.en_completo))
      and (case when m.desbloqueo_fecha is not null then public.hoy_de(p_alumno) >= m.desbloqueo_fecha
                when p.plan = 'membresia' then public.semana_del_alumno(p_alumno) >= m.drip_membresia_semana
                else public.semana_del_alumno(p_alumno) >= m.drip_completo_semana end))
$$;

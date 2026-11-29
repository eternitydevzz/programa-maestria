-- Exámenes que bloquean el avance (Jose, 27 nov): un módulo se abre con su semana (drip) Y con el examen del módulo
-- anterior aprobado, uno detrás de otro, también dentro de la semana 1 («Uno detrás de otro», Jose).
--   · «Anterior» = el módulo publicado, visible, no «próximamente», no bonus, del plan del alumno, con el orden más alto
--     por debajo. El primero (M01) y el bonus no dependen de nada.
--   · Si el anterior no tiene un examen publicado con preguntas, no bloquea (el bloqueo se activa al publicar exámenes).
--   · Lo que el alumno ya tenía abierto no se cierra nunca: cuenta modulos_avisados (el cron de cada hora apunta ahí cada
--     módulo que se le abre). Antes de cambiar la regla se apunta todo lo que hoy tiene abierto cada alumno.
--     Efecto conocido: un módulo abierto en la última hora (el cron va a los :13) no manda el email 9.
-- modulo_abierto() mantiene su firma y sus permisos: vale a la vez para clases (clase_visible), vídeo, buscador y tests.

create function public.modulo_anterior_de(p_alumno uuid, p_modulo uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select a.id
  from public.modulos m
  join public.perfiles p on p.id = p_alumno
  join public.modulos a on a.orden < m.orden and not a.es_bonus and a.estado = 'publicada' and not a.oculto and not a.proximamente
    and ((p.plan = 'membresia' and a.en_membresia) or (p.plan = 'completo' and a.en_completo))
  where m.id = p_modulo and not m.es_bonus
  order by a.orden desc
  limit 1
$$;
revoke execute on function public.modulo_anterior_de(uuid, uuid) from public, anon, authenticated;

create function public.examen_previo_ok(p_alumno uuid, p_modulo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with ant as (select public.modulo_anterior_de(p_alumno, p_modulo) as id),
       examen as (
         select t.id from public.tests t, ant
         where t.modulo_id = ant.id and t.estado = 'publicada' and jsonb_array_length(t.preguntas) > 0)
  select (select id from ant) is null
      or not exists (select 1 from examen)
      or exists (select 1 from public.intentos_test i join examen e on e.id = i.test_id where i.alumno_id = p_alumno and i.aprobado)
$$;
revoke execute on function public.examen_previo_ok(uuid, uuid) from public, anon, authenticated;

-- Lo que hoy está abierto se queda abierto (con la regla vieja, antes de cambiarla)
insert into public.modulos_avisados (alumno_id, modulo_id)
select p.id, m.id from public.perfiles p cross join public.modulos m
where p.rol = 'alumno' and public.modulo_abierto(p.id, m.id)
on conflict do nothing;

create or replace function public.modulo_abierto(p_alumno uuid, p_modulo uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.modulos m join public.perfiles p on p.id = p_alumno
    where m.id = p_modulo and m.estado = 'publicada' and not m.oculto and not m.proximamente
      and ((p.plan = 'membresia' and m.en_membresia) or (p.plan = 'completo' and m.en_completo))
      and (case when m.desbloqueo_fecha is not null then public.hoy_de(p_alumno) >= m.desbloqueo_fecha
                when p.plan = 'membresia' then public.semana_del_alumno(p_alumno) >= m.drip_membresia_semana
                else public.semana_del_alumno(p_alumno) >= m.drip_completo_semana end)
      and (exists (select 1 from public.modulos_avisados av where av.alumno_id = p_alumno and av.modulo_id = m.id)
           or public.examen_previo_ok(p_alumno, m.id)))
$$;

-- Arreglo de 202611270002 (prueba del 27 nov): «uno detrás de otro» se saltaba un eslabón. Si M18 estaba cerrado por el
-- examen de M01 y M18 no tenía examen, M19 se abría. Ahora la cadena de EXÁMENES se mira entera: el anterior tiene que
-- tener su propia cadena cumplida (o estar ya abierto: modulos_avisados) y, si tiene examen publicado, aprobado.
-- No mira la SEMANA del anterior: el orden de los módulos no siempre va con su semana (sobre todo en el Club), y la
-- semana de cada módulo ya la mira modulo_abierto(). Termina siempre: el anterior tiene un orden menor (baja hasta M01).
-- mis_modulos_bloqueados(): si la cadena del anterior tampoco está cumplida, anterior_titulo va null (la causa está antes).

create or replace function public.examen_previo_ok(p_alumno uuid, p_modulo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with ant as (select public.modulo_anterior_de(p_alumno, p_modulo) as id),
       examen as (
         select t.id from public.tests t, ant
         where t.modulo_id = ant.id and t.estado = 'publicada' and jsonb_array_length(t.preguntas) > 0)
  select (select id from ant) is null
      or ((exists (select 1 from public.modulos_avisados av, ant where av.alumno_id = p_alumno and av.modulo_id = ant.id)
           or public.examen_previo_ok(p_alumno, (select id from ant)))
          and (not exists (select 1 from examen)
               or exists (select 1 from public.intentos_test i join examen e on e.id = i.test_id where i.alumno_id = p_alumno and i.aprobado)))
$$;
revoke execute on function public.examen_previo_ok(uuid, uuid) from public, anon, authenticated;

create or replace function public.mis_modulos_bloqueados() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('modulo_id', m.id,
           'anterior_titulo', case when exists (select 1 from public.modulos_avisados av2 where av2.alumno_id = p.id and av2.modulo_id = a.id)
                                     or public.examen_previo_ok(p.id, a.id) then a.titulo end) order by m.orden), '[]'::jsonb)
  from public.modulos m
  join public.perfiles p on p.id = (select auth.uid())
  join public.modulos a on a.id = public.modulo_anterior_de(p.id, m.id)
  where p.rol = 'alumno' and m.estado = 'publicada' and not m.oculto and not m.proximamente and not m.es_bonus
    and ((p.plan = 'membresia' and m.en_membresia) or (p.plan = 'completo' and m.en_completo))
    and (case when m.desbloqueo_fecha is not null then public.hoy_de(p.id) >= m.desbloqueo_fecha
              when p.plan = 'membresia' then public.semana_del_alumno(p.id) >= m.drip_membresia_semana
              else public.semana_del_alumno(p.id) >= m.drip_completo_semana end)
    and not exists (select 1 from public.modulos_avisados av where av.alumno_id = p.id and av.modulo_id = m.id)
    and not public.examen_previo_ok(p.id, m.id)
$$;
revoke execute on function public.mis_modulos_bloqueados() from public, anon;
grant execute on function public.mis_modulos_bloqueados() to authenticated;

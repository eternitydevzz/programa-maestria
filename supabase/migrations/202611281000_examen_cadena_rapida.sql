-- Revisión final (28 nov): examen_previo_ok en UNA consulta. La versión de 202611270004 se llamaba a sí misma por toda la
-- cadena (hasta ~24 módulos) y modulo_abierto() va en RLS fila a fila: 200 clases de un alumno en la semana 30 tardaban
-- 896 ms en local. Misma regla, sin recursión:
--   la cadena de anteriores = los módulos válidos del plan del alumno con orden MENOR, de mayor a menor (es lo que
--   devuelve modulo_anterior_de() paso a paso). Se recorre desde el más cercano:
--     · si un módulo tiene examen publicado sin aprobar → cerrado (aunque más abajo haya algo abierto);
--     · si un módulo ya estaba abierto para el alumno (modulos_avisados) → abierto (lo de debajo ya no cuenta);
--     · si se acaba la cadena sin cortes → abierto.
--   Es decir: abierto si no hay ningún examen sin aprobar, o si el primer módulo ya abierto llega antes que el primero
--   con el examen sin aprobar. Igual que antes: el bonus y el primer módulo no dependen de nada.
-- Comprobado antes de cambiarla: los mismos resultados en 1.056 casos (alumnos × módulos × 6 semanas distintas).

create or replace function public.examen_previo_ok(p_alumno uuid, p_modulo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with cadena as (
    select row_number() over (order by a.orden desc) as k,
      exists (select 1 from public.modulos_avisados av where av.alumno_id = p_alumno and av.modulo_id = a.id) as ya_abierto,
      exists (select 1 from public.tests t where t.modulo_id = a.id and t.estado = 'publicada' and jsonb_array_length(t.preguntas) > 0
              and not exists (select 1 from public.intentos_test i where i.test_id = t.id and i.alumno_id = p_alumno and i.aprobado)) as sin_aprobar
    from public.modulos m
    join public.perfiles p on p.id = p_alumno
    join public.modulos a on a.orden < m.orden and not a.es_bonus and a.estado = 'publicada' and not a.oculto and not a.proximamente
      and ((p.plan = 'membresia' and a.en_membresia) or (p.plan = 'completo' and a.en_completo))
    where m.id = p_modulo and not m.es_bonus
  ),
  primeros as (
    select (select min(k) from cadena where sin_aprobar) as corte, (select min(k) from cadena where ya_abierto) as abierto
  )
  select corte is null or (abierto is not null and abierto < corte) from primeros
$$;
revoke execute on function public.examen_previo_ok(uuid, uuid) from public, anon, authenticated;

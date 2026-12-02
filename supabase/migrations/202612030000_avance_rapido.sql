-- Panel → Alumnos y Resumen se cortaban por tiempo (Cristian, 2 dic: «carga súper lento», error 216755166:
-- «canceling statement due to statement timeout»). avance_alumno() miraba modulo_abierto() una vez por CLASE (~220) y
-- por alumno; ahora una vez por MÓDULO. Mismo resultado (comprobado: 0 diferencias en 53 perfiles) y ~10 veces más
-- rápido (panel_alumnos: 7,9 s → 1,1 s medido en producción dentro de una transacción deshecha).
create or replace function public.avance_alumno(p_alumno uuid) returns int
language sql stable security definer set search_path = '' as $$
  with abiertos as (select m.id from public.modulos m where public.modulo_abierto(p_alumno, m.id)),
  abiertas as (
    select c.id from public.clases c join public.perfiles p on p.id = p_alumno join abiertos a on a.id = c.modulo_id
    where c.estado = 'publicada' and (p.plan = 'completo' or not c.solo_completo)
  )
  select case when count(*) = 0 then 0
              else round(100.0 * count(*) filter (where exists (select 1 from public.progreso g where g.alumno_id = p_alumno and g.clase_id = a.id)) / count(*))::int end
  from abiertas a
$$;
revoke execute on function public.avance_alumno(uuid) from public, anon, authenticated;

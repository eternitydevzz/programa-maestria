-- Puntos hacia atrás por publicar (Cristian, 4 nov: «sí, dárselos»): las publicaciones que los alumnos hicieron antes de
-- 202611040002 suman +10 con la misma regla (solo alumnos, no como equipo, como mucho 3 por alumno y día). Con la fecha
-- de la publicación, para que cuente en su día y en el Ranking como si se hubiera dado entonces. Insert normal en
-- puntos: sus triggers (nivel, GHL) se ejecutan como siempre. Si ya los tiene, no se repiten (unique de puntos).
insert into public.puntos (alumno_id, motivo, referencia, puntos, fecha)
select x.autor_id, 'publicacion', x.id, (select (valor ->> 'publicacion')::int from public.ajustes where clave = 'puntos'), x.creada_en
from (
  select p.id, p.autor_id, p.creada_en,
         row_number() over (partition by p.autor_id, (p.creada_en at time zone coalesce(pf.zona_horaria, 'America/New_York'))::date order by p.creada_en) as n
  from public.publicaciones p join public.perfiles pf on pf.id = p.autor_id
  where not p.como_equipo and pf.rol = 'alumno'
) x
where x.n <= 3
on conflict (alumno_id, motivo, referencia) do nothing;

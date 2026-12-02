-- Contrato C7 (mejoras 15 y 8, 2 dic): tareas, su estado y los avisos vistos.
\ir _comun.sql

-- El equipo (editor d) crea una tarea para todos y una solo para el completo (b)
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
insert into public.tareas (id, titulo, detalle, creada_por) values ('10000000-0000-4000-8000-000000000001', 'Para todos', 'Hazlo', '00000000-0000-0000-0000-00000000000d');
insert into public.tareas (id, titulo, alumno_id, creada_por) values ('10000000-0000-4000-8000-000000000002', 'Solo para b', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000d');
select pg_temp.falla($$insert into public.tareas (titulo, enlace) values ('Con enlace raro', 'javascript:alert(1)')$$, 'enlace que no es https ni / NO');

-- El Club (a) ve la de todos pero no la de b; no crea tareas
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.tareas) = 1, 'un alumno ve las tareas para todos, no las de otro');
select pg_temp.falla($$insert into public.tareas (titulo) values ('Me la invento')$$, 'el alumno NO crea tareas');
select pg_temp.falla($$insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000a', 'manual', '10000000-0000-4000-8000-000000000002', 'hecha')$$, 'NO marca una tarea que no es suya');

-- b marca la suya y la de todos; no puede aprobarse a sí mismo
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.tareas) = 2, 'b ve la de todos y la suya');
insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000b', 'manual', '10000000-0000-4000-8000-000000000002', 'hecha');
insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000b', 'manual', '10000000-0000-4000-8000-000000000001', 'hecha');
select pg_temp.ok((select count(*) from public.tareas_estado) = 2, 'el alumno marca sus tareas como hechas');
select pg_temp.falla($$insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000b', 'clase', (select m01_01 from ids), 'aprobada')$$, 'el alumno NO se aprueba');
select pg_temp.falla($$update public.tareas_estado set estado = 'aprobada' where referencia = '10000000-0000-4000-8000-000000000002'$$, 'el alumno NO cambia a aprobada');
insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000b', 'clase', (select m01_01 from ids), 'hecha');
select pg_temp.ok((select count(*) from public.tareas_estado where origen = 'clase') = 1, 'el alumno marca la tarea de una clase que ve');
select pg_temp.falla($$insert into public.tareas_estado (alumno_id, origen, referencia, estado) values ('00000000-0000-0000-0000-00000000000b', 'clase', gen_random_uuid(), 'hecha')$$, 'NO marca una clase que no ve');

-- El equipo aprueba una y devuelve otra
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
update public.tareas_estado set estado = 'aprobada', revisado_por = '00000000-0000-0000-0000-00000000000d' where referencia = '10000000-0000-4000-8000-000000000002';
update public.tareas_estado set estado = 'devuelta', revisado_por = '00000000-0000-0000-0000-00000000000d' where referencia = '10000000-0000-4000-8000-000000000001';
select pg_temp.ok((select count(*) from public.tareas_estado where revisado_por is not null) = 2, 'el equipo aprueba y devuelve');

-- b: no desmarca la aprobada; sí vuelve a marcar la devuelta
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
delete from public.tareas_estado where referencia = '10000000-0000-4000-8000-000000000002';
select pg_temp.ok((select estado from public.tareas_estado where referencia = '10000000-0000-4000-8000-000000000002') = 'aprobada', 'el alumno NO desmarca una aprobada');
update public.tareas_estado set estado = 'hecha', revisado_por = null where referencia = '10000000-0000-4000-8000-000000000001';
select pg_temp.ok((select estado from public.tareas_estado where referencia = '10000000-0000-4000-8000-000000000001') = 'hecha', 'el alumno vuelve a marcar una devuelta');

-- a no ve los estados de b
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.tareas_estado) = 0, 'un alumno NO ve los estados de otro');

-- Avisos vistos: cada uno los suyos
insert into public.avisos_vistos (alumno_id, tipo, clave) values ('00000000-0000-0000-0000-00000000000a', 'sigue', '2026-12-02');
select pg_temp.falla($$insert into public.avisos_vistos (alumno_id, tipo, clave) values ('00000000-0000-0000-0000-00000000000a', 'sigue', '2026-12-02')$$, 'el mismo aviso NO se marca dos veces');
select pg_temp.falla($$insert into public.avisos_vistos (alumno_id, tipo, clave) values ('00000000-0000-0000-0000-00000000000b', 'sigue', 'x')$$, 'NO marca avisos de otro');
select pg_temp.falla($$insert into public.avisos_vistos (alumno_id, tipo, clave) values ('00000000-0000-0000-0000-00000000000a', 'otro', 'x')$$, 'tipo de aviso desconocido NO');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.avisos_vistos) = 0, 'un alumno NO ve los avisos de otro');

-- El interruptor del directo empieza apagado y el alumno no lo lee
select pg_temp.ok((select count(*) from public.ajustes where clave = 'avisos') = 0, 'el alumno NO lee el interruptor');
select pg_temp.yo_mismo();
select pg_temp.ok((select valor ->> 'directo' from public.ajustes where clave = 'avisos') = 'false', 'el popup del directo empieza apagado');

select 'RLS tareas y avisos: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

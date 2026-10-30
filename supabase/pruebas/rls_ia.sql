-- Pruebas de RLS de las tablas de IA (entrega 0): generaciones_ia, preguntas_maestro, respuestas_guardadas y uso_maestro.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- Un admin de prueba y una fila en cada tabla (escritas como el servidor) ---------------------
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000010', 'admin-rls@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-000000000010', 'Admin RLS', 'admin-rls@test.dev', 'admin', null, 'activo', 'manual', true, now());
insert into public.generaciones_ia (herramienta, clase_id, modelo, tokens_in, tokens_out, coste, por)
  values ('generar', (select m01_01 from ids), 'simulador', 0, 0, 0, '00000000-0000-0000-0000-00000000000d');
insert into public.preguntas_maestro (alumno_id, pregunta, fuente) values
  ('00000000-0000-0000-0000-00000000000a', 'Pregunta del club', 'ia'),
  ('00000000-0000-0000-0000-00000000000b', 'Pregunta del completo', 'ia');
insert into public.uso_maestro (alumno_id, dia, mensajes) values ('00000000-0000-0000-0000-00000000000a', current_date, 1);

-- Alumno -------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.generaciones_ia), 'el alumno NO lee generaciones_ia (el gasto)');
select pg_temp.ok((select count(*) from public.preguntas_maestro) = 1 and (select pregunta from public.preguntas_maestro) = 'Pregunta del club', 'el alumno lee solo SUS preguntas a Maestro');
select pg_temp.ok(not exists (select 1 from public.uso_maestro), 'el alumno NO lee uso_maestro');
select pg_temp.falla($$insert into public.generaciones_ia (herramienta, modelo, tokens_in, tokens_out, coste) values ('maestro','simulador',0,0,0)$$, 'el alumno NO puede apuntar gasto en generaciones_ia');
select pg_temp.falla($$insert into public.preguntas_maestro (alumno_id, pregunta, fuente) values ('00000000-0000-0000-0000-00000000000a','x','ia')$$, 'el alumno NO puede escribir en preguntas_maestro (solo el servidor)');
select pg_temp.falla($$insert into public.uso_maestro (alumno_id, dia, mensajes) values ('00000000-0000-0000-0000-00000000000a', current_date + 1, 0)$$, 'el alumno NO puede escribir en uso_maestro (no se salta el límite)');
select pg_temp.falla($$insert into public.respuestas_guardadas (pregunta, respuesta, origen) values ('x','y','equipo')$$, 'el alumno NO puede crear respuestas guardadas');

-- Editor -------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
insert into public.respuestas_guardadas (pregunta, variantes, respuesta, origen, estado) values ('¿Cómo Instalo Claude?', '{"Configuración inicial"}', 'Así.', 'equipo', 'publicada');
select pg_temp.ok((select busqueda from public.respuestas_guardadas where pregunta = '¿Cómo Instalo Claude?') = '?como instalo claude? configuracion inicial', 'el editor crea una respuesta guardada (búsqueda sin tildes ni mayúsculas; unaccent cambia ¿ por ?)');
select pg_temp.ok(not exists (select 1 from public.generaciones_ia), 'el editor NO lee generaciones_ia (solo el admin)');
select pg_temp.ok(not exists (select 1 from public.preguntas_maestro), 'el editor NO lee las preguntas de los alumnos');

-- El alumno no lee las respuestas guardadas ni publicadas (la búsqueda irá por función, Fase 6)
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.respuestas_guardadas), 'el alumno NO lee respuestas_guardadas directamente');

-- Admin --------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-000000000010');
select pg_temp.ok((select count(*) from public.generaciones_ia where modelo = 'simulador' and coste = 0) >= 1, 'el admin lee generaciones_ia (el apunte del simulador, coste 0)');
select pg_temp.ok((select count(*) from public.preguntas_maestro where pregunta like 'Pregunta del %') = 2, 'el admin lee las preguntas de todos');
select pg_temp.ok(not exists (select 1 from public.uso_maestro), 'ni el admin lee uso_maestro (solo servidor / RPC)');

-- Sin sesión ---------------------------------------------------------------------------------
select pg_temp.yo_mismo();
set local role anon;
select pg_temp.ok(not exists (select 1 from public.generaciones_ia) and not exists (select 1 from public.preguntas_maestro)
  and not exists (select 1 from public.respuestas_guardadas) and not exists (select 1 from public.uso_maestro), 'sin sesión no se lee ninguna tabla de IA');
reset role;

select 'RLS IA: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

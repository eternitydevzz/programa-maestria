-- Contratos C1 y C4 (oleada 0, 1 dic). C1: las 6 secciones nuevas llegan ocultas y Bolsa y Mentor son del completo por
-- defecto. C4: los avisos a los admins van a public.notificaciones con alumno_id = el admin; cada uno lee solo los suyos.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- C1 · la migración 202612011400 las deja ocultas (seccion_abierta se llama sin rol: anon y authenticated no pueden)
select pg_temp.ok(coalesce((select (valor -> s ->> 'oculta')::boolean from public.ajustes where clave = 'secciones'), false), s || ' llega oculta')
from unnest(array['carreras', 'tareas', 'bolsa', 'canjear', 'buzon', 'mentor']) s;
select pg_temp.ok(not public.seccion_abierta(s, p), s || ' oculta: NO abierta para ' || p)
from unnest(array['carreras', 'tareas', 'bolsa', 'canjear', 'buzon', 'mentor']) s, unnest(array['membresia', 'completo']) p;

-- Sin ajustes (el valor de siempre): Bolsa y Mentor solo del completo; las otras 4, de los dos planes
delete from public.ajustes where clave = 'secciones';
select pg_temp.ok(not public.seccion_abierta(s, 'membresia'), 'Club sin ajustes: NO ' || s) from unnest(array['bolsa', 'mentor']) s;
select pg_temp.ok(public.seccion_abierta(s, 'completo'), 'completo sin ajustes: sí ' || s) from unnest(array['bolsa', 'mentor']) s;
select pg_temp.ok(public.seccion_abierta(s, p), p || ' sin ajustes: sí ' || s)
from unnest(array['carreras', 'tareas', 'canjear', 'buzon']) s, unnest(array['membresia', 'completo']) p;
select pg_temp.ok(not public.seccion_abierta('calendario', 'membresia') and public.seccion_abierta('calendario', 'completo'), 'Calendario sigue igual');

-- C4 · un aviso para un admin: lo lee ese admin, no un alumno
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'admin-c4@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta, acceso_hasta)
values ('00000000-0000-0000-0000-0000000000a1', 'Admin C4', 'admin-c4@test.dev', 'admin', null, 'activo', 'manual', true, now(), null);
insert into public.notificaciones (alumno_id, tipo, texto, enlace) values ('00000000-0000-0000-0000-0000000000a1', 'canje', 'Canje pendiente de prueba', '/admin/canjes');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from public.notificaciones where tipo = 'canje') = 1, 'el admin lee su aviso');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.notificaciones where tipo = 'canje') = 0, 'un alumno NO lee el aviso del admin');
select pg_temp.falla($$insert into public.notificaciones (alumno_id, tipo, texto) values ('00000000-0000-0000-0000-0000000000a1', 'canje', 'falso')$$, 'un alumno NO escribe avisos a un admin');

select pg_temp.yo_mismo();
select 'RLS secciones nuevas y avisos admin: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

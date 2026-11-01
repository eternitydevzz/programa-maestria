-- Pruebas de la Fase L · L3 (migración 1301) y L4 (1302): Simulador (3 ayudas, una petición cada vez), zona horaria, campos del perfil,
-- alumno pausado, tope de respuestas guardadas, usos sin perder sumas y limpieza.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- Las funciones del servidor no las llama nadie con sesión (se mira el permiso: llamarlas sin él tumba el Postgres local)
select pg_temp.ok(not has_function_privilege('authenticated', 'public.gastar_ayuda_simulador(uuid,uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.devolver_ayuda_simulador(uuid,uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.ocupar_llamada_simulador(uuid,uuid)', 'execute')
  and not has_function_privilege('anon', 'public.ocupar_llamada_simulador(uuid,uuid)', 'execute'), 'ayudas y ocupar la llamada: solo el servidor');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.limpiar_tablas()', 'execute')
  and not has_function_privilege('authenticated', 'public.sumar_uso_respuesta(uuid)', 'execute'), 'limpieza y usos de respuestas: solo el servidor');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.devolver_mensaje_maestro(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.devolver_mensaje_maestro(uuid)', 'execute'), 'devolver el uso de Maestro: solo el servidor');
select pg_temp.ok(has_function_privilege('authenticated', 'public.contar_guardada_maestro()', 'execute')
  and not has_function_privilege('anon', 'public.contar_guardada_maestro()', 'execute'), 'el tope de guardadas: con sesión, nunca anon');

-- 1) Simulador ---------------------------------------------------------------------------------------------------------
insert into public.simulador_escenarios (nombre, negocio, dificultad, textos) values ('Prueba L3', 'Negocio de prueba', 'facil', '{}');
create temp table ll as
select (select id from public.simulador_escenarios where nombre = 'Prueba L3') as escenario, gen_random_uuid() as id;
insert into public.simulador_llamadas (id, alumno_id, escenario_id, objetivo)
  select id, '00000000-0000-0000-0000-00000000000b', escenario, 'diagnostico' from ll;
\set llamada '(select id from ll)'
\set completo '''00000000-0000-0000-0000-00000000000b'''
\set club '''00000000-0000-0000-0000-00000000000a'''

select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :completo) = 2, '1.ª ayuda: quedan 2');
select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :completo) = 1, '2.ª ayuda: queda 1');
select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :completo) = 0, '3.ª ayuda: quedan 0');
select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :completo) = -1, 'la 4.ª ayuda NO se da (tope de 3)');
select pg_temp.ok((select ayudas from public.simulador_llamadas where id = :llamada) = 3, 'la llamada guarda 3 ayudas, no 4');
select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :club) = -1, 'otro alumno NO gasta ayudas de una llamada ajena');
select public.devolver_ayuda_simulador(:llamada, :completo);
select pg_temp.ok((select ayudas from public.simulador_llamadas where id = :llamada) = 2, 'si Claude falla, la ayuda se devuelve');
select pg_temp.falla($$update public.simulador_llamadas set ayudas = 4$$, 'la tabla NO acepta más de 3 ayudas');

select pg_temp.ok(public.ocupar_llamada_simulador(:llamada, :completo), 'el primer mensaje ocupa la llamada');
select pg_temp.ok(not public.ocupar_llamada_simulador(:llamada, :completo), 'un segundo mensaje (o terminar) a la vez NO entra');
update public.simulador_llamadas set ocupada_desde = now() - interval '4 minutes' where id = :llamada;
select pg_temp.ok(public.ocupar_llamada_simulador(:llamada, :completo), 'si se quedó ocupada más de 3 minutos, se puede volver a usar');
update public.simulador_llamadas set ocupada_desde = null, terminada = true where id = :llamada;
select pg_temp.ok(not public.ocupar_llamada_simulador(:llamada, :completo), 'una llamada terminada NO se ocupa');
select pg_temp.ok(public.gastar_ayuda_simulador(:llamada, :completo) = -1, 'una llamada terminada NO da ayudas');
select pg_temp.ok(not public.ocupar_llamada_simulador(:llamada, :club), 'otro alumno NO ocupa una llamada ajena');

-- 2) Zona horaria ------------------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.perfiles set zona_horaria = 'America/Mexico_City' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select zona_horaria from public.perfiles where id = '00000000-0000-0000-0000-00000000000b') = 'America/Mexico_City', 'el alumno guarda una zona válida (la de su navegador)');
select pg_temp.falla($$update public.perfiles set zona_horaria = 'Marte/Olimpo' where id = '00000000-0000-0000-0000-00000000000b'$$, 'una zona que no existe NO se guarda');
select pg_temp.yo_mismo();
select pg_temp.falla($$update public.perfiles set zona_horaria = 'UTC+99' where id = '00000000-0000-0000-0000-00000000000a'$$, 'ni con la clave del servidor entra una zona no válida');

-- 3) Campos del perfil -------------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.perfiles set whatsapp = '+34600000000' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select whatsapp from public.perfiles where id = '00000000-0000-0000-0000-00000000000b') = '+34600000000', 'WhatsApp en E.164 se guarda');
select pg_temp.falla($$update public.perfiles set whatsapp = '600 000 000' where id = '00000000-0000-0000-0000-00000000000b'$$, 'WhatsApp sin prefijo NO se guarda');
update public.perfiles set github_usuario = 'octo-cat' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select github_usuario from public.perfiles where id = '00000000-0000-0000-0000-00000000000b') = 'octo-cat', 'el completo guarda su usuario de GitHub');
select pg_temp.falla($$update public.perfiles set github_usuario = 'mal--nombre' where id = '00000000-0000-0000-0000-00000000000b'$$, 'un usuario de GitHub con «--» NO se guarda');
select pg_temp.falla($$update public.perfiles set github_usuario = '-guion' where id = '00000000-0000-0000-0000-00000000000b'$$, 'un usuario de GitHub que empieza por guion NO se guarda');
update public.perfiles set foto_url = '00000000-0000-0000-0000-00000000000b/' || gen_random_uuid() || '.webp' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select foto_url from public.perfiles where id = '00000000-0000-0000-0000-00000000000b') like '00000000-0000-0000-0000-00000000000b/%.webp', 'la foto en su carpeta se guarda');
select pg_temp.falla($$update public.perfiles set foto_url = '00000000-0000-0000-0000-00000000000a/foto.webp' where id = '00000000-0000-0000-0000-00000000000b'$$, 'una foto de la carpeta de otro NO se guarda');
select pg_temp.falla($$update public.perfiles set foto_url = '00000000-0000-0000-0000-00000000000b/../x.webp' where id = '00000000-0000-0000-0000-00000000000b'$$, 'una foto con «..» NO se guarda');
select pg_temp.falla($$update public.perfiles set ultimo_acceso = now() + interval '1 year' where id = '00000000-0000-0000-0000-00000000000b'$$, 'el alumno NO cambia su último acceso');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$update public.perfiles set github_usuario = 'octocat' where id = '00000000-0000-0000-0000-00000000000a'$$, 'el Club NO guarda usuario de GitHub (Sistemas es del completo)');
update public.perfiles set nombre = 'Club Sigue' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select nombre from public.perfiles where id = '00000000-0000-0000-0000-00000000000a') = 'Club Sigue', 'el Club sigue cambiando su nombre');

select pg_temp.yo_mismo();
update public.perfiles set ultimo_acceso = now() where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select ultimo_acceso from public.perfiles where id = '00000000-0000-0000-0000-00000000000b') > now() - interval '1 minute', 'el servidor sí guarda el último acceso');

-- 9) Pausado: no cambia nada de su perfil ------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.falla($$update public.perfiles set nombre = 'Pausado Cambia' where id = '00000000-0000-0000-0000-00000000000c'$$, 'el pausado NO cambia su nombre');
select pg_temp.falla($$update public.perfiles set tour_visto = true, tratamiento = 'femenino' where id = '00000000-0000-0000-0000-00000000000c'$$, 'el pausado NO cambia la bienvenida ni el tratamiento');
select pg_temp.falla($$update public.perfiles set avisos_email = false where id = '00000000-0000-0000-0000-00000000000c'$$, 'el pausado NO cambia sus avisos');
select pg_temp.falla($$select public.contar_guardada_maestro()$$, 'el pausado NO usa Maestro (ni las guardadas)');

-- 7) Maestro: 50 guardadas al día y usos sin perder sumas -------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select bool_and(public.contar_guardada_maestro()) from generate_series(1, 50)), 'las 50 primeras respuestas guardadas del día entran');
select pg_temp.ok(not public.contar_guardada_maestro(), 'la 51.ª del día NO entra');
select pg_temp.yo_mismo();
select pg_temp.ok((select guardadas = 50 and mensajes = 0 from public.uso_maestro where alumno_id = '00000000-0000-0000-0000-00000000000b' and dia = public.hoy_de('00000000-0000-0000-0000-00000000000b')),
  'las guardadas NO gastan usos de la IA (mensajes sigue en 0)');
insert into public.respuestas_guardadas (pregunta, respuesta, origen, estado) values ('Pregunta L3 usos', 'Respuesta.', 'equipo', 'publicada');
select public.sumar_uso_respuesta(id) from public.respuestas_guardadas where pregunta = 'Pregunta L3 usos';
select public.sumar_uso_respuesta(id) from public.respuestas_guardadas where pregunta = 'Pregunta L3 usos';
select pg_temp.ok((select usos from public.respuestas_guardadas where pregunta = 'Pregunta L3 usos') = 2, 'usos + 1 dos veces = 2 (la suma va en la base)');

-- 5) Limpieza ----------------------------------------------------------------------------------------------------------
insert into public.limites (clave, ventana_inicio, intentos) values ('prueba-l3:vieja', now() - interval '3 days', 9), ('prueba-l3:nueva', now(), 1);
insert into public.solicitudes (nombre, email, estado, creado_en) values
  ('Vieja Sin Verificar', 'vieja-l3@test.dev', 'sin_verificar', now() - interval '8 days'),
  ('Nueva Sin Verificar', 'nueva-l3@test.dev', 'sin_verificar', now() - interval '6 days'),
  ('Vieja Pendiente', 'pendiente-l3@test.dev', 'pendiente', now() - interval '30 days');
create temp table limpieza as select public.limpiar_tablas() as r;
select pg_temp.ok((select (r ->> 'limites')::int >= 1 and (r ->> 'solicitudes')::int >= 1 from limpieza), 'la limpieza dice cuántas filas borró');
select pg_temp.ok(not exists (select 1 from public.limites where clave = 'prueba-l3:vieja') and exists (select 1 from public.limites where clave = 'prueba-l3:nueva'),
  'la limpieza borra los límites vencidos y deja los de hoy');
select pg_temp.ok(not exists (select 1 from public.solicitudes where email = 'vieja-l3@test.dev')
  and exists (select 1 from public.solicitudes where email = 'nueva-l3@test.dev')
  and exists (select 1 from public.solicitudes where email = 'pendiente-l3@test.dev'),
  'la limpieza borra solo las sin verificar de más de 7 días (las pendientes se quedan)');

-- L4 (migración 1302): ordenar Sistemas todo o nada, índices y hook del JWT ----------------------------------------------
select pg_temp.yo_mismo();
create temp table orden_sis as select array_agg(id order by orden desc, id) as al_reves, count(*) as n from public.sistemas;
grant select on orden_sis to authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select public.ordenar_sistemas((select al_reves from orden_sis));
select pg_temp.ok((select array_agg(id order by orden) from public.sistemas) = (select al_reves from orden_sis), 'el editor ordena los Sistemas de una vez');
select pg_temp.falla($$select public.ordenar_sistemas((select al_reves[1:n - 1] from orden_sis))$$, 'una lista incompleta NO cambia el orden');
select pg_temp.falla($$select public.ordenar_sistemas((select al_reves[1:n - 1] || al_reves[1] from orden_sis))$$, 'una lista con repetidos NO cambia el orden');
select pg_temp.ok((select array_agg(id order by orden) from public.sistemas) = (select al_reves from orden_sis), 'tras los fallos el orden sigue entero');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.ordenar_sistemas((select al_reves from orden_sis))$$, 'el alumno NO ordena Sistemas');
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from pg_indexes where schemaname = 'public'
  and indexname in ('auditoria_objeto_idx', 'emails_salida_para_idx', 'entregables_clase_id_idx')) = 3, 'los 3 índices nuevos existen');
select pg_temp.ok((select proconfig from pg_proc where oid = 'public.custom_access_token_hook'::regproc) @> array['search_path=""'], 'el hook del JWT lleva search_path vacío');
select pg_temp.ok((public.custom_access_token_hook(jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000d', 'claims', '{}'::jsonb)) #>> '{claims,user_role}') = 'editor',
  'el hook sigue poniendo el rol en el JWT');

-- Cambiar el email (Cristian, 1 nov): cuando Auth confirma el email nuevo, perfiles lo copia y quita email_rebota
select pg_temp.yo_mismo();
update public.perfiles set email_rebota = true where id = '00000000-0000-0000-0000-00000000000a';
update auth.users set email = 'club-nuevo@test.dev' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select email = 'club-nuevo@test.dev' and not email_rebota from public.perfiles where id = '00000000-0000-0000-0000-00000000000a'),
  'al confirmar el email nuevo en Auth, perfiles lo copia y quita la marca de rebote');
update public.perfiles set email_rebota = true where id = '00000000-0000-0000-0000-00000000000a';
update auth.users set last_sign_in_at = now() where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select email_rebota from public.perfiles where id = '00000000-0000-0000-0000-00000000000a'),
  'otros cambios en Auth (entrar) NO quitan la marca de rebote');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$update public.perfiles set email = 'otro@test.dev' where id = '00000000-0000-0000-0000-00000000000a'$$, 'el alumno sigue sin poder cambiar perfiles.email a mano');
select pg_temp.yo_mismo();

-- Interruptor «Enviarle emails» de la ficha (Cristian, 1 nov): el admin lo cambia; el alumno no
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000011', 'admin-emails@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-000000000011', 'Admin emails', 'admin-emails@test.dev', 'admin', null, 'activo', 'manual', true, now());
select pg_temp.como('00000000-0000-0000-0000-000000000011');
update public.perfiles set email_rebota = true where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select email_rebota from public.perfiles where id = '00000000-0000-0000-0000-00000000000b'), 'el admin desactiva los emails de un alumno');
update public.perfiles set email_rebota = false where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select not email_rebota from public.perfiles where id = '00000000-0000-0000-0000-00000000000b'), 'el admin los vuelve a activar');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$update public.perfiles set email_rebota = true where id = '00000000-0000-0000-0000-00000000000b'$$, 'el alumno NO toca su interruptor de emails');
select pg_temp.yo_mismo();

select 'RLS seguridad (L3 y L4): ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

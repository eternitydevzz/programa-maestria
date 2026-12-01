-- Pruebas de RLS de la Fase 4 (B1): entregables, pre-revisión, puntos, notificaciones, ranking y aviso del drip.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- Más personas: un revisor y un alumno real (sin es_prueba), para ver que el ranking no mezcla prueba y real ---------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000020', 'revisor-rls@test.dev'),
  ('00000000-0000-0000-0000-000000000021', 'real-rls@ejemplo.com');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-000000000020', 'Revisor RLS', 'revisor-rls@test.dev', 'revisor', null, 'activo', 'manual', true, now()),
  ('00000000-0000-0000-0000-000000000021', 'Real Ranking', 'real-rls@ejemplo.com', 'alumno', 'completo', 'activo', 'manual', false, now());
-- Puntos del pausado y del real (escritos como el servidor): ninguno debe salir en el ranking del completo de prueba
insert into public.puntos (alumno_id, motivo, referencia, puntos) values
  ('00000000-0000-0000-0000-00000000000c', 'ajuste_admin', gen_random_uuid(), 9000),
  ('00000000-0000-0000-0000-000000000021', 'ajuste_admin', gen_random_uuid(), 8000);

create temp table e (id uuid, nombre text);
grant all on e to authenticated, anon;

-- Enviar: solo el completo, en una clase que ve --------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids), 'hola')$$,
  'el Club NO puede enviar entregables');

select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000c', (select m01_01 from ids), 'hola')$$,
  'el pausado NO puede enviar entregables');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
with x as (insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids), 'Mi entregable') returning id)
insert into e select id, 'primero' from x;
select pg_temp.ok((select count(*) from public.entregables) = 1, 'el completo envía un entregable en una clase que ve');
select pg_temp.ok((select sum(puntos) from public.puntos where motivo = 'entregable_enviado') = 20, 'enviar suma +20');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids), 'otro')$$,
  'NO se envía otro mientras uno espera revisión');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m02_01 from ids), 'x')$$,
  'NO se envía en una clase que aún no se abre (drip)');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids), 'x')$$,
  'NO se envía a nombre de otro alumno');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto, estado) values ('00000000-0000-0000-0000-00000000000b', (select m01_08 from ids), 'x', 'aprobado')$$,
  'el alumno NO puede enviarse un entregable ya aprobado');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, enlace) values ('00000000-0000-0000-0000-00000000000b', (select m01_08 from ids), 'javascript:alert(1)')$$,
  'un enlace que no es https:// se rechaza');
select pg_temp.falla($$update public.entregables set texto = 'cambiado'$$, 'el alumno NO puede editar su entregable');
select pg_temp.falla($$insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-00000000000b', 'ajuste_admin', gen_random_uuid(), 999)$$,
  'el alumno NO puede darse puntos');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.sumar_puntos(uuid, public.motivo_puntos, uuid)', 'execute'),
  'el alumno NO puede llamar a sumar_puntos()');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.entregables), 'un alumno NO ve los entregables de otro');
select pg_temp.ok(not exists (select 1 from public.puntos), 'un alumno NO ve los puntos de otro');

select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(not exists (select 1 from public.entregables), 'el editor NO ve entregables');

-- Pre-revisión (la escribe el servidor): solo revisor y admin -------------------------------------
select pg_temp.yo_mismo();
insert into public.entregables_prerevision (entregable_id, resultado, modelo) values ((select id from e), '{"criterios":[]}', 'simulador');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.entregables_prerevision), 'el alumno NO lee la pre-revisión de la IA');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(not exists (select 1 from public.entregables_prerevision), 'el editor NO lee la pre-revisión');

-- Revisar --------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-000000000020');
select pg_temp.ok(exists (select 1 from public.entregables where id = (select id from e)), 'el revisor lee los entregables');
select pg_temp.ok(exists (select 1 from public.entregables_prerevision), 'el revisor lee la pre-revisión');
select pg_temp.falla($$update public.entregables set texto = 'otro texto' where id = (select id from e)$$, 'el revisor NO cambia el texto del alumno');
select pg_temp.falla($$update public.entregables set alumno_id = '00000000-0000-0000-0000-00000000000a' where id = (select id from e)$$, 'el revisor NO cambia el alumno');
select pg_temp.falla($$update public.entregables set estado = 'a_corregir' where id = (select id from e)$$, 'pedir cambios sin feedback se rechaza');
update public.entregables set estado = 'a_corregir', feedback = 'Concreta el sistema' where id = (select id from e);
select pg_temp.ok((select revisado_por from public.entregables where id = (select id from e)) = '00000000-0000-0000-0000-000000000020',
  'revisado_por lo pone la base de datos (quien revisa)');
select pg_temp.falla($$update public.entregables set estado = 'aprobado' where id = (select id from e)$$, 'un entregable ya revisado NO se vuelve a revisar');

select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.notificaciones where alumno_id = '00000000-0000-0000-0000-00000000000b' and tipo = 'entregable') = 1,
  'pedir cambios crea la notificación del alumno');
select pg_temp.ok(exists (select 1 from public.emails_salida where clave_unica = '11:' || (select id from e) and tipo = 11 and datos ->> 'feedback' = 'Concreta el sistema'),
  'pedir cambios encola el email 11 con el feedback');
select pg_temp.ok(exists (select 1 from public.emails_salida where clave_unica = '12:' || (select id from e) || ':00000000-0000-0000-0000-000000000020'),
  'enviar encola el email 12 para el revisor');
select pg_temp.ok(not exists (select 1 from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'entregable_aprobado'),
  'pedir cambios NO suma +30');

-- Reenviar tras «A corregir» y aprobar --------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids), 'Corregido');
select pg_temp.ok((select count(*) from public.entregables) = 2, 'tras «A corregir» se reenvía y queda el historial');
select pg_temp.ok((select count(*) from public.puntos where motivo = 'entregable_enviado') = 1, 'reenviar NO vuelve a sumar +20');

select pg_temp.como('00000000-0000-0000-0000-000000000020');
update public.entregables set estado = 'aprobado', feedback = 'Muy bien' where alumno_id = '00000000-0000-0000-0000-00000000000b' and estado = 'enviado';

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select sum(puntos) from public.puntos where motivo = 'entregable_aprobado') = 30, 'aprobar suma +30');
select pg_temp.falla($$insert into public.entregables (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids), 'otra vez')$$,
  'tras «Aprobado» NO se envía otra vez');
select pg_temp.ok((select count(*) from public.notificaciones) = 2, 'el alumno ve sus 2 notificaciones');
update public.notificaciones set leida = true;
select pg_temp.ok(not exists (select 1 from public.notificaciones where not leida), 'el alumno marca sus notificaciones como leídas');
select pg_temp.falla($$update public.notificaciones set texto = 'otro'$$, 'el alumno NO cambia el texto de una notificación');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.notificaciones), 'un alumno NO ve las notificaciones de otro');

-- Puntos por clase y por módulo (trigger en progreso) -------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids));
delete from public.progreso where clase_id = (select m01_01 from ids);
insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids));
select pg_temp.ok((select count(*) from public.puntos where motivo = 'clase') = 1 and (select sum(puntos) from public.puntos) = 10,
  'clase completada suma +10 una sola vez (desmarcar y volver a marcar no suma)');
-- El Club termina M01: cuentan solo las clases de su plan (sin las «solo completo»)
insert into public.progreso (alumno_id, clase_id)
select '00000000-0000-0000-0000-00000000000a', c.id from public.clases c join public.modulos m on m.id = c.modulo_id
where m.codigo = 'M01' and c.estado = 'publicada' and not c.solo_completo and c.id <> (select m01_01 from ids);
select pg_temp.ok((select puntos from public.puntos where motivo = 'modulo') = 50, 'el Club que termina las clases de su plan en M01 suma +50 de módulo');

-- Ranking ---------------------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(exists (select 1 from public.ranking('siempre') where soy_yo and puntos = 50), 'el ranking incluye mi fila con mis puntos');
-- 10 por cada clase del Club en M01 + 50 del módulo (contado aquí, no escrito a mano: el contenido de M01 puede cambiar)
select pg_temp.ok(exists (select 1 from public.ranking('7d') where nombre = 'Club H.' and puntos = 50 + 10 * (
    select count(*) from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M01' and c.estado = 'publicada' and not c.solo_completo)),
  'el ranking de 7 días suma los puntos de la semana (nombre corto)');
select pg_temp.ok(not exists (select 1 from public.ranking('siempre') where nombre in ('Pausado', 'Real R.')), 'el ranking de prueba NO enseña al pausado ni a las cuentas reales');
select pg_temp.ok((select array_to_string(proargnames[2:], ',') from pg_proc where proname = 'ranking' and pronamespace = 'public'::regnamespace)
  = 'puesto,nombre,foto_url,nivel,nivel_nombre,puntos,soy_yo,estrellas', 'ranking() NO devuelve ids ni emails (estrellas: Puntos v2, 1 dic)');
select pg_temp.falla($$select * from public.ranking('1 año')$$, 'un periodo no válido da error');
select pg_temp.ok((public.mi_nivel() ->> 'puntos')::int = 50 and public.mi_nivel() ->> 'nivel' is null and (public.mi_nivel() ->> 'faltan_puntos')::int = 250,
  'mi_nivel(): 50 puntos, sin nivel, faltan 250 para Aprendiz');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.nivel_alumno(uuid)', 'execute'), 'nadie lee el nivel de otro por su id');
select pg_temp.ok((select count(*) from public.ranking_niveles()) = 5 and (select f from public.ranking_niveles() where nivel = 'mago') = 'Maga', 'ranking_niveles(): los 5 niveles con su nombre y su cuenta');
select pg_temp.ok((public.reglas_puntos() ->> 'entregable_aprobado')::int = 30, 'el alumno lee cómo se ganan los puntos (reglas_puntos)');

select pg_temp.como('00000000-0000-0000-0000-000000000021');
select pg_temp.ok(exists (select 1 from public.ranking('siempre') where soy_yo and puntos = 8000)
  and not exists (select 1 from public.ranking('siempre') where nombre = 'Completo H.'), 'una cuenta real ve el ranking real, sin las de prueba');
select pg_temp.yo_mismo();
select pg_temp.ok(not has_function_privilege('anon', 'public.ranking(text)', 'execute'), 'sin sesión no se llama al ranking');

-- Aviso del drip ----------------------------------------------------------------------------------------------
-- «Club Semana 2» se dio de alta hace 8 días: M02 se le abrió ayer → notificación + email 9, una sola vez.
-- Lo abierto el primer día (M01…) no se avisa.
select pg_temp.ok(public.avisar_modulos_abiertos() >= 1, 'el cron del drip avisa de los módulos recién abiertos');
select pg_temp.ok(exists (select 1 from public.notificaciones where alumno_id = '00000000-0000-0000-0000-00000000000e' and tipo = 'modulo'
    and texto = 'Se abrió un módulo nuevo: ' || (select titulo from public.modulos where codigo = 'M02'))   -- sin el código (3 nov)
  and exists (select 1 from public.emails_salida where clave_unica like '9:00000000-0000-0000-0000-00000000000e:%'),
  'M02 abierto en la semana 2: notificación y email 9');
select pg_temp.ok(not exists (select 1 from public.notificaciones where tipo = 'modulo'
    and alumno_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000e')
    and texto = 'Se abrió un módulo nuevo: ' || (select titulo from public.modulos where codigo = 'M01')), 'lo abierto el día del alta NO se avisa');
select pg_temp.ok(public.avisar_modulos_abiertos() = 0, 'el aviso de un módulo no se repite');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.avisar_modulos_abiertos()', 'execute'), 'solo el servidor lanza el aviso del drip');


-- ================================== Fase 5 (B2) ==================================
select pg_temp.yo_mismo();
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000022', 'admin-b2@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-000000000022', 'Admin B2', 'admin-b2@test.dev', 'admin', null, 'activo', 'manual', true, now());
insert into public.anuncios (titulo, texto, desde, hasta, activo) values
  ('Activo', 'Se ve ahora', now() - interval '1 day', null, true),
  ('Futuro', 'Todavía no', now() + interval '2 days', null, true),
  ('Apagado', 'No se ve', now() - interval '1 day', null, false);

-- Anuncios ---------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.anuncios) = 1 and (select titulo from public.anuncios) = 'Activo', 'el alumno ve solo el anuncio activo y en fecha');
select pg_temp.falla($$insert into public.anuncios (titulo, texto) values ('Mío', 'No debería')$$, 'el alumno NO crea anuncios');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(not exists (select 1 from public.anuncios), 'el pausado NO ve anuncios');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.falla($$insert into public.anuncios (titulo, texto) values ('Del editor', 'No debería')$$, 'el editor NO crea anuncios');
select pg_temp.como('00000000-0000-0000-0000-000000000022');
select pg_temp.ok((select count(*) from public.anuncios where titulo in ('Activo','Futuro','Apagado')) = 3, 'el admin ve todos los anuncios');
insert into public.anuncios (titulo, texto) values ('Del admin', 'Programado por el admin');
select pg_temp.ok(exists (select 1 from public.anuncios where titulo = 'Del admin'), 'el admin crea anuncios');
select pg_temp.falla($$insert into public.anuncios (titulo, texto, enlace) values ('Malo', 'Enlace raro', 'javascript:alert(1)')$$, 'un enlace que no es https:// ni /ruta se rechaza');

-- Funciones del panel ---------------------------------------------------------------------------------
select pg_temp.ok((public.panel_resumen() ->> 'con_acceso') is not null and (public.panel_resumen() ? 'borrados'), 'el admin lee el resumen');
select pg_temp.ok(exists (select 1 from public.panel_avance_modulos()), 'el admin lee el avance por módulo');
select pg_temp.como('00000000-0000-0000-0000-000000000020');
select pg_temp.falla($$select public.panel_resumen()$$, 'el revisor NO lee el resumen (solo admin)');
select pg_temp.falla($$select * from public.panel_avance_modulos()$$, 'el revisor NO lee el avance por módulo');
select pg_temp.ok(exists (select 1 from public.panel_alumnos() where email = 'completo@test.dev' and avance is not null and semana = 1),
  'el revisor lee la lista de alumnos (solo lectura)');
select pg_temp.ok(not exists (select 1 from public.panel_alumnos() where email = 'real-rls@ejemplo.com'), 'la lista de prueba NO mezcla cuentas reales');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.falla($$select * from public.panel_alumnos()$$, 'el editor NO lee la lista de alumnos (sin emails ni WhatsApp)');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select * from public.panel_alumnos()$$, 'un alumno NO lee la lista de alumnos');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.avance_alumno(uuid)', 'execute'), 'nadie lee el avance de otro por su id');
select pg_temp.ok(not exists (select 1 from public.auditoria), 'un alumno NO lee la auditoría (registro de seguridad)');

-- Cola de GHL: «módulo terminado» solo de cuentas reales ------------------------------------------------
select pg_temp.yo_mismo();
insert into public.puntos (alumno_id, motivo, referencia, puntos)
values ('00000000-0000-0000-0000-000000000021', 'modulo', (select id from public.modulos where codigo = 'M01'), 50);
select pg_temp.ok(exists (select 1 from public.eventos_ghl where tipo = 'modulo_terminado' and datos ->> 'email' = 'real-rls@ejemplo.com' and datos ->> 'modulo' = 'M01'),
  'terminar un módulo encola «modulo_terminado» para GHL');
select pg_temp.ok(not exists (select 1 from public.eventos_ghl where tipo = 'modulo_terminado' and datos ->> 'email' = 'club@test.dev'),
  'una cuenta de prueba NO encola eventos de GHL');

-- Cola de GHL: cambios de acceso (migración 202611010005) solo de cuentas reales y solo pago fallido, pausado y baja
update public.perfiles set estado = 'aviso_impago' where id = '00000000-0000-0000-0000-000000000021';
update public.perfiles set estado = 'pausado' where id = '00000000-0000-0000-0000-000000000021';
update public.perfiles set estado = 'activo' where id = '00000000-0000-0000-0000-000000000021';
update public.perfiles set nombre = 'Real Ranking' where id = '00000000-0000-0000-0000-000000000021';
update public.perfiles set estado = 'pausado' where id = '00000000-0000-0000-0000-00000000000a';
update public.perfiles set estado = 'activo' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select array_agg(datos ->> 'estado' order by datos ->> 'estado') from public.eventos_ghl
                    where tipo = 'acceso' and datos ->> 'email' = 'real-rls@ejemplo.com') = array['aviso_impago', 'pausado'],
  'pago fallido y pausado encolan «acceso» para GHL; volver a activo o cambiar el nombre, no');
select pg_temp.ok(not exists (select 1 from public.eventos_ghl where tipo = 'acceso' and datos ->> 'email' = 'club@test.dev'),
  'una cuenta de prueba pausada NO encola «acceso»');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.ghl_cambio_acceso()', 'execute'), 'ghl_cambio_acceso: solo el servidor');

-- Pedir que se borren mis datos -----------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.borrados_pedidos (alumno_id, motivo) values ('00000000-0000-0000-0000-00000000000a', 'Ya no lo uso');
select pg_temp.ok((select count(*) from public.borrados_pedidos) = 1, 'el alumno pide que se borren sus datos y ve su petición');
select pg_temp.falla($$insert into public.borrados_pedidos (alumno_id) values ('00000000-0000-0000-0000-00000000000a')$$, 'NO hay dos peticiones pendientes');
select pg_temp.falla($$insert into public.borrados_pedidos (alumno_id) values ('00000000-0000-0000-0000-00000000000b')$$, 'NO se pide el borrado de otro');
update public.borrados_pedidos set estado = 'rechazado';
select pg_temp.ok((select estado from public.borrados_pedidos) = 'pendiente', 'el alumno NO aprueba ni rechaza su petición');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.borrados_pedidos), 'un alumno NO ve la petición de otro');
select pg_temp.como('00000000-0000-0000-0000-000000000022');
select pg_temp.ok((select count(*) from public.borrados_pedidos where alumno_id = '00000000-0000-0000-0000-00000000000a') = 1, 'el admin ve las peticiones de borrado');
select pg_temp.ok((public.panel_resumen() ->> 'borrados')::int >= 1, 'el resumen cuenta las peticiones de borrado');

-- «Hecho cuando» de la Fase 5: el revisor no edita contenido (y el editor no ve entregables: arriba) ---------------
select pg_temp.como('00000000-0000-0000-0000-000000000020');
update public.modulos set titulo = 'cambiado por el revisor' where codigo = 'M01';
update public.clases set titulo = 'cambiado por el revisor' where id = (select m01_01 from ids);
update public.clases_contenido set resumen = 'cambiado por el revisor' where clase_id = (select m01_01 from ids);
select pg_temp.yo_mismo();
select pg_temp.ok(not exists (select 1 from public.modulos where titulo = 'cambiado por el revisor')
  and not exists (select 1 from public.clases where titulo = 'cambiado por el revisor')
  and not exists (select 1 from public.clases_contenido where resumen = 'cambiado por el revisor'), 'el revisor NO edita módulos, clases ni su contenido');

-- ================================== Fase 7 (B3) ==================================
select pg_temp.yo_mismo();
create temp table d as
with x as (insert into public.directos (titulo, inicio, enlace_sala) values ('Directo de prueba', now() + interval '5 minutes', 'https://sala.test/secreta') returning id) select id from x;
grant select on d to authenticated;

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.directos), 'el Club NO ve los directos');
select pg_temp.ok(public.enlaces_repos() is null and public.ajustes_directos() is null, 'el Club NO lee los repos ni los ajustes de los directos');
select pg_temp.ok(not exists (select 1 from public.sistemas_proximamente()), 'el Club NO ve los sistemas «Próximamente»');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(exists (select id, titulo, inicio from public.directos where id = (select id from d)), 'el completo ve los directos (sin el enlace)');
select pg_temp.falla($$select enlace_sala from public.directos$$, 'el completo NO puede leer el enlace de la sala');
select pg_temp.falla($$select * from public.directos$$, 'select * tampoco da el enlace (permiso por columna)');
select pg_temp.falla($$select * from public.directos_equipo(now() - interval '1 day', now() + interval '1 day')$$, 'el alumno NO llama a directos_equipo()');
select pg_temp.falla($$insert into public.asistencias_directo (alumno_id, directo_id, que_quiere_ver) values ('00000000-0000-0000-0000-00000000000b', (select id from d), 'Quiero ver ventas')$$,
  'el alumno NO inserta su asistencia a mano (solo /api/directos/[id]/unirme)');
select pg_temp.falla($$insert into public.directos (titulo, inicio) values ('Mío', now())$$, 'el alumno NO crea directos');
select pg_temp.ok((public.enlaces_repos() ->> 'jarvis-os') like 'https://github.com/%', 'el completo lee el enlace de su repo');
select pg_temp.ok((select count(*) from public.sistemas_proximamente() where slug in ('ads-dashboard', 'lead-tracking')) = 2 and not exists (select 1 from public.sistemas where estado = 'borrador'),
  'el completo ve el nombre de los sistemas en borrador («Próximamente»), pero NO su fila');
select pg_temp.ok(public.ajustes_directos() ? 'hora' and not (public.ajustes_directos() ? 'enlace_sala'), 'el completo lee el horario de los directos, sin el enlace');

-- La asistencia la escribe el servidor: +20 una sola vez
select pg_temp.yo_mismo();
insert into public.asistencias_directo (alumno_id, directo_id, que_quiere_ver) values ('00000000-0000-0000-0000-00000000000b', (select id from d), 'Quiero ver cierres');
select pg_temp.falla($$insert into public.asistencias_directo (alumno_id, directo_id, que_quiere_ver) values ('00000000-0000-0000-0000-00000000000b', (select id from d), 'Otra vez')$$, 'una sola asistencia por directo');
select pg_temp.ok((select count(*) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'directo' and referencia = (select id from d) and puntos = 20) = 1,
  'entrar a un directo suma +20 una sola vez');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.asistencias_directo) = 1, 'el alumno ve su asistencia');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.asistencias_directo), 'un alumno NO ve la asistencia de otro');

-- Equipo: el panel lee el enlace y cuántos entraron; solo el admin escribe
select pg_temp.como('00000000-0000-0000-0000-000000000020');
select pg_temp.ok((select enlace_sala from public.directos_equipo(now() - interval '1 day', now() + interval '1 day') where id = (select id from d)) = 'https://sala.test/secreta'
  and (select entraron from public.directos_equipo(now() - interval '1 day', now() + interval '1 day') where id = (select id from d)) = 1, 'el equipo lee el enlace y cuántos entraron');
select pg_temp.ok(exists (select 1 from public.asistencias_directo), 'el equipo lee las respuestas del popup');
select pg_temp.falla($$insert into public.directos (titulo, inicio) values ('Del revisor', now())$$, 'el revisor NO crea directos');
select pg_temp.como('00000000-0000-0000-0000-000000000022');
insert into public.directos (titulo, inicio) values ('Del admin', now() + interval '2 days');
select pg_temp.yo_mismo();
select pg_temp.ok(exists (select 1 from public.directos where titulo = 'Del admin'), 'el admin crea directos');
select pg_temp.ok((select count(*) from public.sistemas where slug in ('ads-dashboard','lead-tracking') and estado = 'borrador') = 2, 'Ads Dashboard y Lead Tracking en borrador');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.sistemas where slug = 'ads-dashboard'), 'un sistema en borrador NO lo ve el alumno');

-- ================================== Fase 6B (Simulador) ==================================
select pg_temp.yo_mismo();
update public.ajustes set valor = '5'::jsonb where clave = 'simulador_llamadas_dia';
insert into public.simulador_escenarios (nombre, negocio, dificultad, activo) values ('Apagado de prueba', 'Prueba', 'facil', false);
create temp table esc as select id from public.simulador_escenarios where activo order by orden limit 1;
grant select on esc to authenticated;
insert into public.simulador_llamadas (alumno_id, escenario_id, objetivo) values ('00000000-0000-0000-0000-00000000000b', (select id from esc), 'diagnostico');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not exists (select 1 from public.simulador_escenarios), 'el Club NO ve los escenarios');
select pg_temp.falla($$select public.consumir_llamada_simulador()$$, 'el Club NO puede gastar una llamada (ni por la API)');
select pg_temp.ok(public.llamadas_restantes() is null, 'el Club no tiene llamadas');
select pg_temp.ok(not exists (select 1 from public.simulador_llamadas), 'un alumno NO ve las llamadas de otro');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.simulador_escenarios) >= 4 and not exists (select 1 from public.simulador_escenarios where not activo),
  'el completo ve los escenarios activos (no los apagados)');
select pg_temp.falla($$insert into public.simulador_escenarios (nombre, negocio, dificultad) values ('Mío', 'Mío', 'facil')$$, 'el alumno NO crea escenarios');
select pg_temp.falla($$insert into public.simulador_llamadas (alumno_id, escenario_id, objetivo) values ('00000000-0000-0000-0000-00000000000b', (select id from esc), 'cierre')$$,
  'el alumno NO inserta llamadas a mano (solo /api/simulador)');
select pg_temp.falla($$update public.simulador_llamadas set evaluacion = '{"puntuacion":10}'$$, 'el alumno NO se pone la nota');
select pg_temp.ok((select count(*) from public.simulador_llamadas) = 1, 'el completo ve su historial');
select pg_temp.ok(not exists (select 1 from public.uso_simulador), 'nadie lee uso_simulador directamente');
select pg_temp.ok(public.consumir_llamada_simulador() = 4 and public.consumir_llamada_simulador() = 3 and public.consumir_llamada_simulador() = 2
  and public.consumir_llamada_simulador() = 1 and public.consumir_llamada_simulador() = 0, 'las 5 llamadas del día se cuentan (quedan 4, 3, 2, 1, 0)');
select pg_temp.ok(public.consumir_llamada_simulador() = -1, 'la 6.ª llamada del día se rechaza');
select pg_temp.ok((public.llamadas_restantes() ->> 'usadas')::int = 5 and (public.llamadas_restantes() ->> 'limite')::int = 5, 'llamadas_restantes(): 5 de 5 usadas');

select pg_temp.como('00000000-0000-0000-0000-000000000020');
select pg_temp.ok(exists (select 1 from public.simulador_llamadas) and exists (select 1 from public.simulador_escenarios where not activo), 'el equipo lee las llamadas y todos los escenarios');
select pg_temp.falla($$insert into public.simulador_escenarios (nombre, negocio, dificultad) values ('Del revisor', 'x', 'facil')$$, 'el revisor NO crea escenarios');
select pg_temp.como('00000000-0000-0000-0000-000000000022');
update public.simulador_escenarios set revisado = true where id = (select id from esc);
select pg_temp.yo_mismo();
select pg_temp.ok((select revisado from public.simulador_escenarios where id = (select id from esc)), 'el admin marca un escenario como revisado');

-- Panel → IA (solo admin) -----------------------------------------------------------------------------
select pg_temp.yo_mismo();
insert into public.generaciones_ia (herramienta, alumno_id, modelo, tokens_in, tokens_out, coste)
values ('simulador_personaje', '00000000-0000-0000-0000-00000000000b', 'claude-sonnet-5-5', 1000, 200, 0.004),
       ('simulador_evaluacion', '00000000-0000-0000-0000-00000000000b', 'claude-sonnet-5-5', 3000, 500, 0.011);
select pg_temp.como('00000000-0000-0000-0000-000000000022');
select pg_temp.ok((select (x ->> 'llamadas')::int from jsonb_array_elements(public.panel_ia() -> 'por_herramienta') x where x ->> 'herramienta' = 'simulador_evaluacion') >= 1
  and exists (select 1 from jsonb_array_elements(public.panel_ia() -> 'por_alumno') x where x ->> 'nombre' = 'Completo Hoy')
  and (public.panel_ia() ->> 'gasto_30')::numeric >= 0.015, 'el admin ve el gasto de IA por herramienta y por alumno');
select pg_temp.como('00000000-0000-0000-0000-000000000020');
select pg_temp.falla($$select public.panel_ia()$$, 'el revisor NO ve el gasto de IA');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.panel_ia()$$, 'un alumno NO ve el gasto de IA');

-- Panel → Sistemas: aperturas del repo (contar_apertura_sistema solo suma 1, y solo al completo con acceso) ----------
select pg_temp.yo_mismo();
create temp table ap as select id, slug, aperturas from public.sistemas where estado = 'publicada' order by orden limit 1;
grant select on ap to authenticated;
select pg_temp.ok(not has_function_privilege('anon', 'public.contar_apertura_sistema(text)', 'execute'), 'anon NO puede contar aperturas');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select public.contar_apertura_sistema((select slug from ap));
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select public.contar_apertura_sistema((select slug from ap));
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select public.contar_apertura_sistema((select slug from ap));
select pg_temp.yo_mismo();
select pg_temp.ok((select aperturas from public.sistemas where id = (select id from ap)) = (select aperturas from ap) + 1, 'el completo suma 1 apertura; el Club y el equipo no suman');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.sistemas set aperturas = 999 where id = (select id from ap);
select pg_temp.yo_mismo();
select pg_temp.ok((select aperturas from public.sistemas where id = (select id from ap)) = (select aperturas from ap) + 1, 'el alumno NO escribe aperturas a mano');

-- Ranking: foto_url solo si es de la carpeta del propio alumno (el servidor la firma) ------------------------------------
select pg_temp.yo_mismo();
-- Desde la 1301 la foto de otra carpeta ya no se puede guardar (perfiles_foto_propia); el filtro del ranking queda de segunda barrera
select pg_temp.falla($$update public.perfiles set foto_url = '00000000-0000-0000-0000-00000000000a/foto.webp' where id = '00000000-0000-0000-0000-00000000000b'$$, 'una foto de la carpeta de otro NO se guarda (y el ranking no la daría)');
update public.perfiles set foto_url = '00000000-0000-0000-0000-00000000000b/foto.webp' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select foto_url from public.ranking('siempre') where soy_yo) = '00000000-0000-0000-0000-00000000000b/foto.webp', 'el ranking da la ruta de la foto propia');

select 'RLS alumnos: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

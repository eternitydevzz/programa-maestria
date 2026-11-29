-- Pruebas de la migración 202611270001: datos del onboarding y contratos firmados (pieza 2, 27 nov).
-- Cada alumno ve solo lo suyo; el equipo lo ve todo; nadie escribe desde el navegador (lo hace el servidor tras validar);
-- un alumno tiene como mucho un contrato vigente.
\ir _comun.sql

-- Datos de prueba (como servidor)
insert into public.onboarding (alumno_id, nombre_completo, whatsapp, pais, direccion, ciudad, region, codigo_postal, compra_como, mayor_edad, programa, forma_pago, datos_en)
values ('00000000-0000-0000-0000-00000000000a', 'Club Hoy Pérez', '+34600000000', 'España', 'Calle 1', 'Madrid', 'Madrid', '28001', 'persona', true, null, null, now()),
       ('00000000-0000-0000-0000-00000000000b', 'Completo Hoy López', '+34600000001', 'España', 'Calle 2', 'Sevilla', 'Sevilla', '41001', 'persona', true, 'grupal', 'unico', now());
insert into public.contratos (alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, navegador, vigente)
values ('00000000-0000-0000-0000-00000000000b', 'grupal', 'v2-2026-11-27', repeat('a', 64), '{}', 'Completo Hoy López', '127.0.0.1', 'prueba', true);

-- 1) Cada alumno ve solo lo suyo
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.onboarding) = 1, 'el Club ve solo su onboarding');
select pg_temp.ok((select count(*) from public.contratos) = 0, 'el Club NO ve el contrato de otro');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.onboarding where alumno_id = '00000000-0000-0000-0000-00000000000b') = 1, 'el completo ve su onboarding');
select pg_temp.ok((select count(*) from public.onboarding where alumno_id = '00000000-0000-0000-0000-00000000000a') = 0, 'el completo NO ve el onboarding del Club');
select pg_temp.ok((select count(*) from public.contratos) = 1, 'el completo ve su contrato');

-- 2) El equipo lo ve todo
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.onboarding where alumno_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')) = 2, 'el editor ve los dos onboardings');
select pg_temp.ok((select count(*) from public.contratos where alumno_id = '00000000-0000-0000-0000-00000000000b') = 1, 'el editor ve el contrato');

-- 3) Nadie escribe desde el navegador
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$insert into public.contratos (alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, navegador, vigente)
  values ('00000000-0000-0000-0000-00000000000b', 'vip', 'v2-2026-11-27', repeat('b', 64), '{}', 'X', '1.1.1.1', 'x', false)$$, 'el alumno NO inserta contratos');
select pg_temp.falla($$update public.onboarding set programa = 'vip' where alumno_id = '00000000-0000-0000-0000-00000000000b'$$, 'el alumno NO cambia su programa a mano');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$insert into public.onboarding (alumno_id, nombre_completo, compra_como, mayor_edad) values ('00000000-0000-0000-0000-00000000000a', 'X', 'persona', true)$$, 'el Club NO inserta su onboarding a mano');

-- 4) Como mucho un contrato vigente por alumno (doble clic o dos pestañas)
select pg_temp.yo_mismo();
select pg_temp.falla($$insert into public.contratos (alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, navegador, vigente)
  values ('00000000-0000-0000-0000-00000000000b', 'grupal', 'v2-2026-11-27', repeat('c', 64), '{}', 'Completo Hoy López', '127.0.0.1', 'prueba', true)$$, 'NO hay dos contratos vigentes del mismo alumno');

-- 5) Reglas de los datos
select pg_temp.falla($$insert into public.onboarding (alumno_id, nombre_completo, compra_como, mayor_edad) values ('00000000-0000-0000-0000-00000000000c', 'Pausado', 'persona', false)$$, 'NO se guarda un onboarding de un menor');
select pg_temp.falla($$insert into public.onboarding (alumno_id, nombre_completo, compra_como, mayor_edad) values ('00000000-0000-0000-0000-00000000000c', 'Pausado', 'empresa', true)$$, 'empresa sin nombre de empresa: NO');
select pg_temp.ok(exists (select 1 from storage.buckets where id = 'contratos' and not public), 'el bucket contratos existe y es privado');

select 'RLS onboarding y contratos: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

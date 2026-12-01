-- Contrato C5 (oleada 1, 1 dic): DNI, respuestas y marcas de vídeo y grupo; el Club también firma.
-- Un alumno no lee el DNI de otro; el equipo sí (SPEC 5b). Nadie escribe desde el navegador.
\ir _comun.sql

insert into public.onboarding (alumno_id, nombre_completo, compra_como, mayor_edad, programa, datos_en, dni, respuestas, respuestas_en, video_visto_en, grupo_visto_en)
values ('00000000-0000-0000-0000-00000000000a', 'Club Hoy Pérez', 'persona', true, 'club', now(), 'X1234567Z', '{"1": "Instagram"}', now(), now(), now()),
       ('00000000-0000-0000-0000-00000000000b', 'Completo Hoy López', 'persona', true, 'grupal', now(), 'P9876543', '{"1": "YouTube"}', now(), null, null);
insert into public.contratos (alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, navegador, vigente)
values ('00000000-0000-0000-0000-00000000000a', 'club', 'v3-2026-12', repeat('a', 64), '{}', 'Club Hoy Pérez', '127.0.0.1', 'prueba', true);

select pg_temp.ok((select count(*) from public.contratos where programa = 'club') = 1, 'el Club firma contrato (programa club)');
select pg_temp.falla($$update public.onboarding set dni = 'ab' where alumno_id = '00000000-0000-0000-0000-00000000000a'$$, 'DNI de menos de 3 caracteres NO');
select pg_temp.falla($$update public.onboarding set dni = repeat('x', 41) where alumno_id = '00000000-0000-0000-0000-00000000000a'$$, 'DNI de más de 40 caracteres NO');
select pg_temp.falla($$update public.onboarding set programa = 'otro' where alumno_id = '00000000-0000-0000-0000-00000000000a'$$, 'programa desconocido NO');
select pg_temp.falla($$insert into public.contratos (alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, navegador, vigente)
  values ('00000000-0000-0000-0000-00000000000b', 'otro', 'v3', repeat('b', 64), '{}', 'X Y Z', '1.1.1.1', 'x', false)$$, 'contrato de programa desconocido NO');

-- El DNI: el propio alumno sí, otro alumno no, el equipo sí
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select dni from public.onboarding where alumno_id = '00000000-0000-0000-0000-00000000000a') = 'X1234567Z', 'el alumno lee su DNI');
select pg_temp.ok((select count(*) from public.onboarding where alumno_id = '00000000-0000-0000-0000-00000000000b') = 0, 'un alumno NO lee el DNI de otro');
select pg_temp.falla($$update public.onboarding set dni = 'Z0000000' where alumno_id = '00000000-0000-0000-0000-00000000000a'$$, 'el alumno NO cambia su DNI a mano');
select pg_temp.falla($$update public.onboarding set video_visto_en = now() where alumno_id = '00000000-0000-0000-0000-00000000000a'$$, 'el alumno NO marca el vídeo a mano');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.onboarding where dni is not null and alumno_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')) = 2, 'el equipo lee los DNI');
select pg_temp.ok((select respuestas ->> '1' from public.onboarding where alumno_id = '00000000-0000-0000-0000-00000000000b') = 'YouTube', 'el equipo lee las respuestas');

select pg_temp.yo_mismo();
select pg_temp.ok(not has_column_privilege('anon', 'public.onboarding', 'dni', 'select'), 'anon NO lee el DNI');

select 'RLS onboarding C5: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

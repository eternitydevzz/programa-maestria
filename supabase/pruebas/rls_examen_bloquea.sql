-- Pruebas de la migración 202611270002 (Jose, 27 nov): el módulo siguiente se abre con su semana Y el examen del anterior
-- aprobado, uno detrás de otro (también dentro de la semana 1). Lo que el alumno ya tenía abierto (modulos_avisados) no
-- se cierra nunca. Un módulo anterior sin examen publicado no bloquea. El bonus no depende de nada.
\ir _comun.sql

select pg_temp.ok(not has_function_privilege(r, 'public.examen_previo_ok(uuid,uuid)', 'execute'), r || ' NO llama a examen_previo_ok')
from unnest(array['anon', 'authenticated']) r;

create temp table m as select
  (select id from public.modulos where codigo = 'M01') as m01,   -- orden 1, semana 1
  (select id from public.modulos where codigo = 'M18') as m18,   -- orden 2, semana 1
  (select id from public.modulos where codigo = 'M21') as m21,   -- orden 6, semana 1
  (select id from public.modulos where codigo = 'M02') as m02,   -- orden 7, semana 2
  (select id from public.modulos where codigo = 'B01') as b01;   -- bonus
grant select on m to authenticated;
delete from public.tests where modulo_id in (select m01 from m union select m21 from m);
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m01, 'Examen M01 de prueba', '[{"p":"¿Uno?","o":["a","b","c","d"],"c":0}]', 'publicada' from m;

-- B: completo, alta hoy (semana 1)
select pg_temp.ok(public.examen_previo_ok('00000000-0000-0000-0000-00000000000b', (select m01 from m)), 'M01 (el primero) no depende de nada');
select pg_temp.ok(not public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m18 from m)), 'semana 1 sin aprobar M01: M18 cerrado');
-- Uno detrás de otro: si M18 está cerrado, M19 también, aunque M18 no tenga examen (fallo visto en la prueba del 27 nov)
select pg_temp.ok(not public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select id from public.modulos where codigo = 'M19')),
  'M18 cerrado: M19 también (la cadena no se salta un eslabón)');
select pg_temp.ok(public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m01 from m)), 'M01 abierto');

insert into public.intentos_test (test_id, alumno_id, aciertos, total, aprobado)
select t.id, '00000000-0000-0000-0000-00000000000b', 1, 1, true from public.tests t where t.modulo_id = (select m01 from m);
select pg_temp.ok(public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m18 from m)), 'aprueba M01: M18 abierto al momento');

-- Un intento suspendido no vale
delete from public.intentos_test where alumno_id = '00000000-0000-0000-0000-00000000000b';
insert into public.intentos_test (test_id, alumno_id, aciertos, total, aprobado)
select t.id, '00000000-0000-0000-0000-00000000000b', 0, 1, false from public.tests t where t.modulo_id = (select m01 from m);
select pg_temp.ok(not public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m18 from m)), 'suspendido: M18 sigue cerrado');

-- Examen del anterior en borrador: no bloquea
update public.tests set estado = 'borrador' where modulo_id = (select m01 from m);
select pg_temp.ok(public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m18 from m)), 'M01 sin examen publicado: M18 abierto');
update public.tests set estado = 'publicada' where modulo_id = (select m01 from m);

-- Lo que ya tenía abierto no se cierra
insert into public.modulos_avisados (alumno_id, modulo_id) select '00000000-0000-0000-0000-00000000000b', m18 from m;
select pg_temp.ok(public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m18 from m)), 'M18 ya avisado: sigue abierto aunque falte el examen');

-- La semana sigue mandando: M02 (semana 2) cerrado en la semana 1 aunque el anterior (M21) no tenga examen
select pg_temp.ok(public.examen_previo_ok('00000000-0000-0000-0000-00000000000b', (select m02 from m)), 'M21 sin examen: no bloquea a M02');
select pg_temp.ok(not public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m02 from m)), 'M02 es de la semana 2: cerrado en la semana 1');

-- El bonus no depende de ningún examen
select pg_temp.ok(public.examen_previo_ok('00000000-0000-0000-0000-00000000000b', (select b01 from m)), 'B01 no depende de exámenes');

-- La regla vale también para las clases (RLS): sin aprobar, la clase de M18 no se ve
delete from public.modulos_avisados where alumno_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.clases_contenido cc join public.clases c on c.id = cc.clase_id where c.modulo_id = (select m18 from m)) = 0,
  'M18 cerrado por examen: el contenido de sus clases no se ve');

select 'RLS examen bloquea: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

-- Pruebas de la migración 202611020002 (tests para subir de nivel). Si una comprobación falla lanza un error con su
-- nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

select pg_temp.ok(not has_function_privilege('anon', 'public.corregir_test(uuid,int[])', 'execute')
  and has_function_privilege('authenticated', 'public.corregir_test(uuid,int[])', 'execute')
  and not has_function_privilege('authenticated', 'public.test_disponible(uuid)', 'execute'), 'permisos de las funciones');

-- Un test de módulo publicado (M01, abierta a todos) y uno de nivel (aprendiz), 10 preguntas con la correcta en 0
create temp table pr as select jsonb_agg(jsonb_build_object('p', 'P' || g, 'o', jsonb_build_array('a','b','c','d'), 'c', 0)) as q from generate_series(1, 10) g;
grant select on pr to authenticated, anon;
delete from public.tests;
insert into public.tests (modulo_id, titulo, preguntas, estado)
  select id, 'Test M01', (select q from pr), 'publicada' from public.modulos where codigo = 'M01';
insert into public.tests (nivel, titulo, preguntas, estado) values ('aprendiz', 'Test Aprendiz', (select q from pr), 'publicada');
insert into public.tests (modulo_id, titulo, preguntas) select id, 'Test M02 borrador', (select q from pr) from public.modulos where codigo = 'M02';
create temp table tt as select
  (select id from public.tests where titulo = 'Test M01') as m01,
  (select id from public.tests where titulo = 'Test Aprendiz') as niv,
  (select id from public.tests where titulo = 'Test M02 borrador') as m02;
grant select on tt to authenticated, anon;

-- Alumno del completo (sin puntos: su siguiente nivel es aprendiz)
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.tests) = 0, 'el alumno NO lee la tabla de tests (ni las respuestas)');
select pg_temp.ok(jsonb_array_length(public.mis_tests()) = 2, 've 2 tests: el de M01 y el de su nivel (no el borrador)');
select pg_temp.ok(public.test_para_hacer((select m01 from tt)) -> 'preguntas' -> 0 ->> 'c' is null, 'las preguntas llegan SIN la correcta');
select pg_temp.ok(public.test_para_hacer((select m02 from tt)) is null, 'el test en borrador no se puede hacer');
select pg_temp.falla($$select public.corregir_test((select m02 from tt), array[0,0,0,0,0,0,0,0,0,0])$$, 'NO corrige un test en borrador');

select pg_temp.ok((public.corregir_test((select m01 from tt), array[0,0,0,0,0,0,0,1,1,1]) ->> 'aprobado')::boolean = false, '7/10: suspende');
select pg_temp.ok((select coalesce(sum(puntos), 0) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b') = 0, 'suspender no suma puntos');
select pg_temp.ok((public.corregir_test((select m01 from tt), array[0,0,0,0,0,0,0,0,1,1]) ->> 'puntos')::int = 50, '8/10: aprueba y suma 50');
select pg_temp.ok((public.corregir_test((select m01 from tt), array[0,0,0,0,0,0,0,0,0,0]) ->> 'puntos')::int = 0, 'aprobar otra vez NO suma');
select pg_temp.ok((select sum(puntos) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b') = 50, 'en total, 50 puntos');
select pg_temp.falla($$select public.corregir_test((select m01 from tt), array[0,0,0])$$, 'NO corrige con un número de respuestas distinto');

select pg_temp.ok((public.corregir_test((select niv from tt), array[0,0,0,0,0,0,0,0,0,0]) ->> 'puntos')::int = 250, 'test de nivel: suma lo que faltaba (250)');
select pg_temp.ok(public.mi_nivel() ->> 'nivel' = 'aprendiz', 'y sube a Aprendiz al instante');
select pg_temp.ok(jsonb_array_length(public.mis_tests()) = 1, 'el test de aprendiz ya no sale (ahora toca el de explorador)');
select pg_temp.falla($$insert into public.intentos_test (test_id, alumno_id, aciertos, total, aprobado) values ((select m01 from tt), '00000000-0000-0000-0000-00000000000b', 10, 10, true)$$, 'el alumno NO escribe intentos a mano');

-- Pausado: no hace tests
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(jsonb_array_length(public.mis_tests()) = 0, 'pausado: sin tests');
select pg_temp.falla($$select public.corregir_test((select m01 from tt), array[0,0,0,0,0,0,0,0,0,0])$$, 'pausado: NO corrige');

-- Editor: ve también el borrador y no suma puntos
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(jsonb_array_length(public.mis_tests()) = 3, 'el equipo ve los 3 (también el borrador)');
select pg_temp.ok((public.corregir_test((select m02 from tt), array[0,0,0,0,0,0,0,0,0,0]) ->> 'puntos')::int = 0, 'el equipo prueba sin sumar puntos');

-- Sin sesión: se mira el permiso (llamar a la función sin él tumba el Postgres del CI; 2 nov)
select pg_temp.yo_mismo();
select pg_temp.ok(not has_function_privilege(r, f, 'execute'), 'sin sesión: NO llama a ' || f)
from unnest(array['anon']) r, unnest(array['public.mis_tests()', 'public.test_para_hacer(uuid)', 'public.corregir_test(uuid,int[])']) f;

select 'RLS tests: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

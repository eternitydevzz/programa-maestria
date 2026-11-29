-- Pruebas de la migración 202611270003 (Jose, 27 nov): al corregir, el alumno ve la respuesta correcta y por qué SOLO de
-- las que falló; antes de corregir nunca le llegan ni la correcta ni la explicación. Y lo que necesita la clase y el
-- Classroom: su mejor nota del examen del módulo y qué módulos tiene cerrados por un examen.
\ir _comun.sql

create temp table m as select (select id from public.modulos where codigo = 'M01') as m01, (select id from public.modulos where codigo = 'M18') as m18;
grant select on m to authenticated;
delete from public.tests where modulo_id = (select m01 from m);
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m01, 'Examen M01 de prueba', $j$[
  {"p":"¿Uno?","o":["a","b","c","d"],"c":0,"e":"Porque la primera es la buena."},
  {"p":"¿Dos?","o":["a","b","c","d"],"c":2,"e":"Porque la tercera es la buena."}
]$j$, 'publicada' from m;

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
create temp table t as select id from public.tests limit 0;
select pg_temp.ok((select (public.mi_examen_modulo((select m01 from m)) ->> 'aprobado')::boolean) = false, 'sin hacer: no aprobado');
select pg_temp.ok((select public.mi_examen_modulo((select m01 from m)) ->> 'mejor') is null, 'sin hacer: sin nota');
select pg_temp.ok(not exists (select 1 from jsonb_array_elements(public.test_para_hacer((public.mi_examen_modulo((select m01 from m)) ->> 'id')::uuid) -> 'preguntas') q
  where q ? 'c' or q ? 'e'), 'para hacer: sin la correcta ni la explicación');
select pg_temp.ok(exists (select 1 from jsonb_array_elements(public.mis_modulos_bloqueados()) b where (b ->> 'modulo_id')::uuid = (select m18 from m)),
  'M18 sale como cerrado por el examen de M01');

-- Falla la 2 (responde 1 en vez de 2): la revisión trae solo esa, con su correcta y su explicación
create temp table r as select public.corregir_test((public.mi_examen_modulo((select m01 from m)) ->> 'id')::uuid, array[0, 1]) as j;
select pg_temp.ok((select jsonb_array_length(j -> 'revision') from r) = 1, 'revisión: solo la fallada');
select pg_temp.ok((select (j -> 'revision' -> 0 ->> 'i')::int from r) = 2, 'revisión: es la pregunta 2');
select pg_temp.ok((select (j -> 'revision' -> 0 ->> 'correcta')::int from r) = 2, 'revisión: la correcta es la C');
select pg_temp.ok((select j -> 'revision' -> 0 ->> 'explicacion' from r) = 'Porque la tercera es la buena.', 'revisión: con su explicación');
select pg_temp.ok((select public.mi_examen_modulo((select m01 from m)) ->> 'mejor') = '1/2', 'mejor nota: 1/2');

-- Aprueba: M18 deja de estar cerrado por examen
select public.corregir_test((public.mi_examen_modulo((select m01 from m)) ->> 'id')::uuid, array[0, 2]);
select pg_temp.ok((select (public.mi_examen_modulo((select m01 from m)) ->> 'aprobado')::boolean), 'aprobado');
select pg_temp.ok(not exists (select 1 from jsonb_array_elements(public.mis_modulos_bloqueados()) b where (b ->> 'modulo_id')::uuid = (select m18 from m)),
  'aprobado M01: M18 ya no sale como cerrado');

select 'RLS examen revisión: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

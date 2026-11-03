-- Pruebas de la migración 202611030007 (Maestro sin IA, Cristian 3 nov): buscar en clases y Biblioteca respeta plan,
-- drip, «solo completo» y pausado; el equipo ve lo publicado; el equipo tiene los usos de IA del completo.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

create temp table datos_m as
select (select modulo_id from public.clases where id = (select m02_01 from ids)) as m02,
       (select modulo_id from public.clases where id = (select m01_01 from ids)) as m01,
       (select (valor ->> 'completo')::int from public.ajustes where clave = 'maestro_usos_dia') as usos_completo,
       (select (valor ->> 'membresia')::int from public.ajustes where clave = 'maestro_usos_dia') as usos_club,
       (select array_agg(titulo) from public.clases where modulo_id = (select modulo_id from public.clases where id = (select m01_01 from ids)) and solo_completo) as solo_completo_m01;
grant select on datos_m to authenticated, anon;

-- Permisos: con sesión sí, sin sesión no (se mira el permiso: llamarlas sin él tumba el Postgres local)
select pg_temp.ok(has_function_privilege('authenticated', 'public.maestro_buscar_contenido(text[])', 'execute')
  and not has_function_privilege('anon', 'public.maestro_buscar_contenido(text[])', 'execute'), 'buscar contenido para Maestro: con sesión, nunca anon');
select pg_temp.ok(has_function_privilege('authenticated', 'public.maestro_clases_modulo(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.maestro_clases_modulo(uuid)', 'execute'), 'clases del módulo para Maestro: con sesión, nunca anon');

-- Club: la clase abierta sí; la «solo completo» y la de la semana 2, no
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(exists (select 1 from public.maestro_buscar_contenido(array['prueba']) where tipo = 'clase' and resumen = 'Resumen de prueba M01-01' and aciertos = 1),
  'el Club encuentra sin IA la clase abierta (con su resumen y aciertos)');
select pg_temp.ok(not exists (select 1 from public.maestro_buscar_contenido(array['prueba']) where resumen in ('Resumen de prueba M01-08', 'Resumen de prueba M02-01')),
  'el Club NO encuentra la clase solo completo ni la de la semana 2');
select pg_temp.ok((select count(*) from public.maestro_clases_modulo((select m02 from datos_m))) = 0, 'el Club NO ve las clases de un módulo sin abrir');
select pg_temp.ok((select count(*) from public.maestro_clases_modulo((select m01 from datos_m))) > 0
  and not exists (select 1 from public.maestro_clases_modulo((select m01 from datos_m)) where titulo = any (coalesce((select solo_completo_m01 from datos_m), '{}'))),
  'el Club ve las clases del módulo abierto, sin las solo completo');
select pg_temp.ok((select count(*) from public.maestro_buscar_contenido(array['a', '', '!!'])) = 0, 'palabras vacías o de una letra: nada (y sin error)');

-- Completo: también la solo completo
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(exists (select 1 from public.maestro_buscar_contenido(array['prueba']) where resumen = 'Resumen de prueba M01-08'), 'el completo encuentra la clase solo completo');

-- Pausado: nada de nada
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(not exists (select 1 from public.maestro_buscar_contenido(array['prueba'])), 'el pausado NO encuentra nada (ni clases ni Biblioteca)');
select pg_temp.ok((select count(*) from public.maestro_clases_modulo((select m01 from datos_m))) = 0, 'el pausado NO ve clases del módulo');

-- Equipo: lo publicado y los usos de IA del completo
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(exists (select 1 from public.maestro_buscar_contenido(array['prueba']) where resumen = 'Resumen de prueba M02-01'), 'el editor encuentra lo publicado aunque no tenga plan');
select pg_temp.ok((select count(*) from public.maestro_clases_modulo((select m02 from datos_m))) > 0, 'el editor ve las clases de cualquier módulo publicado');
select pg_temp.ok((select limite from public.usos_maestro_hoy()) = (select usos_completo from datos_m) and (select usos_completo from datos_m) > 0,
  'el editor tiene los usos de IA del completo (antes, 0 de 0)');
select pg_temp.ok(public.consumir_mensaje_maestro() = (select usos_completo from datos_m) - 1, 'el editor gasta un uso de IA y le quedan los del completo menos 1');

-- Los alumnos siguen con los de su plan
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select limite from public.usos_maestro_hoy()) = (select usos_club from datos_m), 'el Club sigue con sus usos');
reset role;

select 'RLS Maestro sin IA: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

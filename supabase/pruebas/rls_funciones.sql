-- Pruebas de la migración 202611020001: nadie llama por la API a las funciones que reciben el id de un alumno, y las
-- políticas siguen igual con las dos funciones nuevas sin id (tengo_acceso y veo_clase).
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- 1) Permisos (se mira el permiso: llamarlas sin él tumba el Postgres local) -----------------------------------------
select pg_temp.ok(not has_function_privilege(r, f, 'execute'), r || ' NO llama a ' || f)
from unnest(array['anon', 'authenticated']) r,
     unnest(array['public.tiene_acceso(uuid)', 'public.hoy_de(uuid)', 'public.semana_del_alumno(uuid)',
                  'public.modulo_abierto(uuid,uuid)', 'public.clase_visible(uuid,uuid)']) f;
select pg_temp.ok(has_function_privilege(r, f, 'execute'), r || ' sí llama a ' || f)
from unnest(array['anon', 'authenticated']) r, unnest(array['public.tengo_acceso()', 'public.veo_clase(uuid)']) f;

-- 2) Las nuevas solo hablan de quien pregunta --------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.tengo_acceso(), 'completo activo: tiene acceso');
select pg_temp.ok(public.veo_clase((select m01_01 from ids)), 'completo: ve M01-01');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(not public.tengo_acceso(), 'pausado: sin acceso');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not public.veo_clase((select m01_08 from ids)), 'Club: NO ve M01-08 (solo completo)');

-- 3) Las políticas siguen igual ---------------------------------------------------------------------------------------
select pg_temp.ok((select count(*) from public.clases_contenido where clase_id = (select m01_08 from ids)) = 0, 'Club: NO lee el contenido de M01-08');
select pg_temp.ok((select count(*) from public.clases_contenido where clase_id = (select m01_01 from ids)) = 1, 'Club: lee el contenido de M01-01');
select pg_temp.falla($$insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000a', (select m01_08 from ids))$$,
  'Club: NO marca hecha una clase que no ve');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000b', (select m01_08 from ids));
select pg_temp.ok((select count(*) from public.progreso where clase_id = (select m01_08 from ids)) = 1, 'completo: marca hecha M01-08');
select pg_temp.ok((select count(*) from public.modulos) > 0, 'completo: ve módulos');

-- 4) Sin sesión: nada, y sin errores de permiso ------------------------------------------------------------------------
select pg_temp.yo_mismo();
set local role anon;
select pg_temp.ok(not public.tengo_acceso(), 'sin sesión: sin acceso');
select pg_temp.ok((select count(*) from public.clases_contenido) = 0, 'sin sesión: no lee contenido (y no da error)');
select pg_temp.ok((select count(*) from public.modulos) = 0, 'sin sesión: no ve módulos (y no da error)');
select pg_temp.yo_mismo();

select 'RLS funciones sin id ajeno: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

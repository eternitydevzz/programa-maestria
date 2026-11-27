-- Pruebas de la migración 202611271700 (Fase 5): qué módulos son nuevos para el alumno (popup «¡Nuevo módulo
-- desbloqueado!»). Sale una vez por módulo, guardado en la base. La primera llamada siembra lo que ya tiene abierto y
-- devuelve [] (sin avalancha para los alumnos actuales ni para lo abierto el día del alta). Nadie marca por otro.
\ir _comun.sql

select pg_temp.ok(not has_function_privilege('anon', 'public.mis_modulos_nuevos()', 'execute'), 'anon NO llama a mis_modulos_nuevos');
select pg_temp.ok(not has_function_privilege('anon', 'public.marcar_modulos_celebrados(uuid[])', 'execute'), 'anon NO llama a marcar_modulos_celebrados');
select pg_temp.ok(has_function_privilege('authenticated', 'public.mis_modulos_nuevos()', 'execute'), 'authenticated llama a mis_modulos_nuevos');

create temp table m as select
  (select id from public.modulos where codigo = 'M02') as m02,   -- semana 2
  (select id from public.modulos where codigo = 'M03') as m03;   -- semana 3
grant select on m to authenticated;

-- Lo que B (completo, alta hoy) tiene abierto hoy, sin bonus: lo que debe quedar sembrado
create temp table abiertos_b as
select mo.id from public.modulos mo
where not mo.es_bonus and public.modulo_abierto('00000000-0000-0000-0000-00000000000b', mo.id);
select pg_temp.ok((select count(*) from abiertos_b) > 0, 'B tiene algún módulo abierto el día del alta');

-- 1.ª llamada: no hay avalancha, siembra todo lo abierto
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mis_modulos_nuevos() = '[]'::jsonb, '1.ª llamada: [] (sin avalancha)');
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.modulos_celebrados where alumno_id = '00000000-0000-0000-0000-00000000000b')
                  = (select count(*) from abiertos_b), '1.ª llamada: siembra todos los módulos abiertos');
select pg_temp.ok(not exists (select 1 from public.modulos_celebrados c join public.modulos mo on mo.id = c.modulo_id
                              where c.alumno_id = '00000000-0000-0000-0000-00000000000b' and mo.es_bonus), 'el bonus no se siembra');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mis_modulos_nuevos() = '[]'::jsonb, '2.ª llamada: sigue []');

-- Llega la semana 2: se abre M02 y solo M02 es nuevo
select pg_temp.yo_mismo();
update public.perfiles set fecha_alta = now() - interval '8 days' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok(public.modulo_abierto('00000000-0000-0000-0000-00000000000b', (select m02 from m)), 'semana 2: M02 abierto');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
create temp table nuevos as select public.mis_modulos_nuevos() as j;
select pg_temp.ok(jsonb_array_length((select j from nuevos)) = 1, 'semana 2: un módulo nuevo');
select pg_temp.ok((select j -> 0 ->> 'id' from nuevos) = (select m02::text from m), 'el nuevo es M02');
select pg_temp.ok((select (j -> 0) ?& array['id', 'titulo', 'slug', 'portada'] from nuevos), 'trae id, titulo, slug y portada');
select pg_temp.ok(public.mis_modulos_nuevos() = (select j from nuevos), 'sin marcar, se repite (el popup aún no se enseñó)');

-- Lo marca: ya no es nuevo
select public.marcar_modulos_celebrados(array[(select m02 from m)]);
select pg_temp.ok(public.mis_modulos_nuevos() = '[]'::jsonb, 'tras marcar M02: []');

-- Un módulo cerrado no se puede marcar de antemano (así no se salta el popup cuando se abra)
select public.marcar_modulos_celebrados(array[(select m03 from m)]);
select pg_temp.yo_mismo();
select pg_temp.ok(not exists (select 1 from public.modulos_celebrados
                              where alumno_id = '00000000-0000-0000-0000-00000000000b' and modulo_id = (select m03 from m)),
  'M03 cerrado: no se marca');

-- A no puede marcar por B: la función solo marca para quien llama
delete from public.modulos_celebrados where alumno_id = '00000000-0000-0000-0000-00000000000b' and modulo_id = (select m02 from m);
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select public.marcar_modulos_celebrados(array[(select m02 from m)]);
select pg_temp.yo_mismo();
select pg_temp.ok(not exists (select 1 from public.modulos_celebrados
                              where alumno_id = '00000000-0000-0000-0000-00000000000b' and modulo_id = (select m02 from m)),
  'A marca M02: a B no le cuenta');

-- La tabla no se toca directamente
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$insert into public.modulos_celebrados (alumno_id, modulo_id)
                       select '00000000-0000-0000-0000-00000000000b', m02 from m$$, 'authenticated NO inserta en modulos_celebrados');
select pg_temp.falla($$select count(*) from public.modulos_celebrados$$, 'authenticated NO lee modulos_celebrados');

-- El equipo no tiene popups ni siembra nada
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(public.mis_modulos_nuevos() = '[]'::jsonb, 'editor: []');
select pg_temp.yo_mismo();
select pg_temp.ok(not exists (select 1 from public.modulos_celebrados where alumno_id = '00000000-0000-0000-0000-00000000000d'),
  'editor: no se siembra nada');

select 'RLS módulos celebrados: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

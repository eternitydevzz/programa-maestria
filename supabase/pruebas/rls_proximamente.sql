-- Pruebas de la migración 202611020003: un módulo en «Próximamente» se ve, pero sus clases no se abren (ni por la API).
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- 1) Los permisos de modulo_abierto no cambian al reemplazarla
select pg_temp.ok(not has_function_privilege(r, 'public.modulo_abierto(uuid,uuid)', 'execute'), r || ' NO llama a modulo_abierto')
from unnest(array['anon', 'authenticated']) r;

-- 2) Antes: el completo ve M01-01
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.veo_clase((select m01_01 from ids)), 'completo: ve M01-01 (sin próximamente)');

-- 3) M01 en «Próximamente»: el módulo se sigue viendo, sus clases no
select pg_temp.yo_mismo();
update public.modulos set proximamente = true where codigo = 'M01';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.modulos where codigo = 'M01') = 1, 'completo: ve la tarjeta de M01');
select pg_temp.ok(not public.veo_clase((select m01_01 from ids)), 'completo: NO abre M01-01 en próximamente');
select pg_temp.ok((select count(*) from public.clases_contenido where clase_id = (select m01_01 from ids)) = 0, 'completo: NO lee el contenido de M01-01');
select pg_temp.falla($$insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids))$$,
  'completo: NO marca hecha una clase de un módulo en próximamente');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not public.veo_clase((select m01_01 from ids)), 'Club: NO abre M01-01 en próximamente');

-- 4) Sin sesión no puede cambiarlo
select pg_temp.yo_mismo();
set local role anon;
update public.modulos set proximamente = false where codigo = 'M01';
select pg_temp.yo_mismo();
select pg_temp.ok((select proximamente from public.modulos where codigo = 'M01'), 'sin sesión: NO quita el próximamente');

-- 5) Al quitarlo se vuelve a abrir
update public.modulos set proximamente = false where codigo = 'M01';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.veo_clase((select m01_01 from ids)), 'completo: vuelve a ver M01-01');

select pg_temp.yo_mismo();
select 'RLS próximamente: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

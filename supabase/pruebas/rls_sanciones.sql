-- Sanciones (2 dic): el alumno ve la suya y solo puede marcarla como vista; no la borra ni la cambia; otro no la ve.
\ir _comun.sql
insert into public.sanciones (id, alumno_id, motivo, puntos, partidas) values ('30000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-00000000000b', 'carreras', 4900, 83);

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.sanciones) = 0, 'otro alumno NO ve la sanción');
select public.ver_sancion('30000000-0000-4000-8000-000000000001');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select vista_en is null from public.sanciones), 'otro alumno NO la marca como vista');
select pg_temp.falla($$insert into public.sanciones (alumno_id, motivo, puntos) values ('00000000-0000-0000-0000-00000000000a', 'carreras', 1)$$, 'el alumno NO crea sanciones');
delete from public.sanciones;
update public.sanciones set puntos = 0;
select pg_temp.ok((select count(*) = 1 and min(puntos) = 4900 from public.sanciones), 'el alumno NO la borra ni la cambia');
select public.ver_sancion('30000000-0000-4000-8000-000000000001');
select pg_temp.ok((select vista_en is not null from public.sanciones), '«Entendido» la marca como vista');

select pg_temp.yo_mismo();
select 'RLS sanciones: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

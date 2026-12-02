-- Contrato C8 (mejora 12, 2 dic): notas libres. Solo su alumno las lee y escribe; ni otro alumno ni el equipo.
\ir _comun.sql

-- Completo (b) crea y edita la suya
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.notas_libres (alumno_id, titulo, texto) values ('00000000-0000-0000-0000-00000000000b', 'Ideas', 'Clínicas dentales');
select pg_temp.ok((select count(*) from public.notas_libres) = 1, 'el alumno crea y lee su nota libre');
update public.notas_libres set texto = 'Gimnasios' where alumno_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.ok((select texto from public.notas_libres) = 'Gimnasios', 'el alumno cambia su nota libre');
select pg_temp.falla($$insert into public.notas_libres (alumno_id, titulo) values ('00000000-0000-0000-0000-00000000000a', 'De otro')$$, 'NO crea notas a nombre de otro');
select pg_temp.falla($$insert into public.notas_libres (alumno_id, titulo) values ('00000000-0000-0000-0000-00000000000b', repeat('x', 121))$$, 'título de más de 120 NO');
select pg_temp.falla($$insert into public.notas_libres (alumno_id, texto) values ('00000000-0000-0000-0000-00000000000b', repeat('x', 20001))$$, 'texto de más de 20.000 NO');

-- Club (a) también tiene notas libres, y no ve las de b
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.notas_libres (alumno_id, titulo) values ('00000000-0000-0000-0000-00000000000a', 'Club');
select pg_temp.ok((select count(*) from public.notas_libres) = 1, 'otro alumno NO lee las notas libres ajenas');
update public.notas_libres set texto = 'pisado' where alumno_id = '00000000-0000-0000-0000-00000000000b';
delete from public.notas_libres where alumno_id = '00000000-0000-0000-0000-00000000000b';

-- El equipo tampoco las lee
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.notas_libres) = 0, 'el equipo NO lee notas libres');

-- Vencido (f): sin acceso no crea
select pg_temp.como('00000000-0000-0000-0000-00000000000f');
select pg_temp.falla($$insert into public.notas_libres (alumno_id, titulo) values ('00000000-0000-0000-0000-00000000000f', 'x')$$, 'sin acceso NO crea notas');

select pg_temp.yo_mismo();
select pg_temp.ok((select texto from public.notas_libres where alumno_id = '00000000-0000-0000-0000-00000000000b') = 'Gimnasios', 'otro alumno NO cambia ni borra notas ajenas');

-- El alumno borra la suya
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
delete from public.notas_libres;
select pg_temp.ok((select count(*) from public.notas_libres) = 0, 'el alumno borra su nota libre');

select pg_temp.yo_mismo();
select 'RLS notas libres: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

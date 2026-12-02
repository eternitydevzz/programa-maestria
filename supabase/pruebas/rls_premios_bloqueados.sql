-- Premios bloqueados (Cristian, 2 dic): el alumno los ve pero no los escribe; canjear() los rechaza.
\ir _comun.sql
update public.ajustes set valor = valor || '{"canjear": {"oculta": false}}'::jsonb where clave = 'secciones';
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-00000000000b', 'test', gen_random_uuid(), 5000);
insert into public.premios_bloqueados (alumno_id, premio) values ('00000000-0000-0000-0000-00000000000b', 'vip_1500');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.premios_bloqueados) = 1, 'el alumno ve sus premios bloqueados');
select pg_temp.falla($$select public.canjear('vip_1500', null)$$, 'un premio bloqueado NO se canjea');
delete from public.premios_bloqueados;   -- RLS: el alumno no borra (0 filas)
select pg_temp.ok((select count(*) from public.premios_bloqueados) = 1, 'el alumno NO se desbloquea un premio');
select pg_temp.falla($$insert into public.premios_bloqueados (alumno_id, premio) values ('00000000-0000-0000-0000-00000000000b', 'max_3000')$$, 'el alumno NO escribe bloqueos');
select pg_temp.ok(public.canjear('pro_club_2000', 'club') is not null, 'los premios no bloqueados sí se canjean');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.premios_bloqueados) = 0, 'otro alumno NO ve los bloqueos ajenos');

select pg_temp.yo_mismo();
select 'RLS premios bloqueados: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

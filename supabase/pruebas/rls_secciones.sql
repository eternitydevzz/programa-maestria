-- Pruebas de la migración 202611020004: las secciones del menú (ajustes.secciones) deciden directos, sistemas y simulador
-- en la base de datos. Sin ajustes, como siempre (Club no; completo sí; entregables solo completo).
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

select pg_temp.ok(not has_function_privilege(r, 'public.seccion_abierta(text,text)', 'execute'), r || ' NO llama a seccion_abierta')
from unnest(array['anon', 'authenticated']) r;

delete from public.ajustes where clave = 'secciones';
insert into public.directos (titulo, tipo, inicio, duracion_min) values ('Directo de prueba RLS', 'semanal', now() + interval '1 day', 60);

-- 1) Sin ajustes: como siempre
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not public.tiene_extra(e), 'Club sin ajustes: NO ' || e) from unnest(array['directos', 'sistemas', 'simulador', 'entregables']) e;
select pg_temp.ok((select count(*) from public.directos where titulo = 'Directo de prueba RLS') = 0, 'Club sin ajustes: NO lee directos');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.tiene_extra(e), 'completo sin ajustes: sí ' || e) from unnest(array['directos', 'sistemas', 'simulador', 'entregables']) e;
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(not public.tiene_extra('directos'), 'pausado: NO directos');

-- 2) Calendario abierto al Club: el Club lee directos; los entregables siguen siendo del completo
select pg_temp.yo_mismo();
insert into public.ajustes (clave, valor) values ('secciones', '{"calendario": {"club": true}}');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(public.tiene_extra('directos'), 'Club con Calendario abierto: sí directos');
select pg_temp.ok((select count(*) from public.directos where titulo = 'Directo de prueba RLS') = 1, 'Club con Calendario abierto: lee el directo');
select pg_temp.ok(not public.tiene_extra('sistemas'), 'Club: sigue sin sistemas');
select pg_temp.ok(not public.tiene_extra('entregables'), 'Club: sigue sin entregables');

-- 3) Simulador quitado al completo y Calendario oculto: nadie
select pg_temp.yo_mismo();
update public.ajustes set valor = '{"calendario": {"club": true, "oculta": true}, "simulador": {"completo": false}}' where clave = 'secciones';
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(not public.tiene_extra('directos'), 'Calendario oculto: Club NO directos');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not public.tiene_extra('directos'), 'Calendario oculto: completo NO directos');
select pg_temp.ok((select count(*) from public.directos where titulo = 'Directo de prueba RLS') = 0, 'Calendario oculto: completo NO lee directos');
select pg_temp.ok(not public.tiene_extra('simulador'), 'Simulador quitado: completo NO simulador');
select pg_temp.ok(public.tiene_extra('sistemas'), 'completo: sigue con sistemas');
select pg_temp.falla($$select public.consumir_llamada_simulador()$$, 'Simulador quitado: completo NO gasta llamadas');

-- 4) Solo el admin escribe los ajustes
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.ajustes set valor = '{}' where clave = 'secciones';
select pg_temp.yo_mismo();
select pg_temp.ok((select valor ? 'simulador' from public.ajustes where clave = 'secciones'), 'un alumno NO cambia las secciones');

select 'RLS secciones: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

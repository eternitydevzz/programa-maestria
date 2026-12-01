-- Puntos v2 (contrato C2, 1 dic): motivos nuevos, estrellas, canjes, mi_saldo() y las estrellas del ranking.
-- mi_saldo() no cuenta los canjes rechazados; los puntos ganados (nivel y ranking) no cambian al canjear.
-- Ojo: nunca se llama por SQL a una función sin permiso de ejecución (en la imagen local tumba Postgres; 31 oct).
\ir _comun.sql

-- Datos (sin RLS): el completo (b) gana 3.000, tiene 1 estrella y pide el premio de 3.000
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-00000000000b', 'ajuste_admin', gen_random_uuid(), 3000);
insert into public.estrellas (alumno_id, motivo, referencia) values ('00000000-0000-0000-0000-00000000000b', 'bolsa', '22222222-2222-2222-2222-222222222222');
insert into public.canjes (id, alumno_id, premio, puntos) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'max_3000', 3000);

select pg_temp.ok('carrera' = any(enum_range(null::public.motivo_puntos)::text[]), 'motivo de puntos «carrera»');
select pg_temp.ok('bolsa_fase' = any(enum_range(null::public.motivo_puntos)::text[]), 'motivo de puntos «bolsa_fase»');
select pg_temp.falla($$insert into public.estrellas (alumno_id, motivo, referencia) values ('00000000-0000-0000-0000-00000000000b', 'bolsa', '22222222-2222-2222-2222-222222222222')$$, 'la misma estrella no se da dos veces');
select pg_temp.falla($$insert into public.estrellas (alumno_id, motivo, referencia) values ('00000000-0000-0000-0000-00000000000b', 'otro', gen_random_uuid())$$, 'estrella con motivo desconocido NO');
select pg_temp.falla($$insert into public.canjes (alumno_id, premio, puntos) values ('00000000-0000-0000-0000-00000000000b', 'otro', 100)$$, 'canje de un premio desconocido NO');
select pg_temp.falla($$insert into public.canjes (alumno_id, premio, puntos) values ('00000000-0000-0000-0000-00000000000b', 'vip_1500', 0)$$, 'canje de 0 puntos NO');
select pg_temp.falla($$insert into public.canjes (alumno_id, premio, puntos, estado) values ('00000000-0000-0000-0000-00000000000b', 'vip_1500', 1500, 'raro')$$, 'canje con estado desconocido NO');

-- El alumno con el canje pendiente: saldo 0, pero sus 3.000 puntos ganados, su nivel y su estrella siguen
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mi_saldo() = 0, 'canje pendiente: saldo 3.000 − 3.000 = 0');
select pg_temp.ok((public.mi_nivel() ->> 'puntos')::int = 3000, 'canjear no baja los puntos del nivel');
select pg_temp.ok((select puntos from public.ranking('siempre') where soy_yo) = 3000, 'canjear no baja los puntos del ranking');
select pg_temp.ok((select estrellas from public.ranking('siempre') where soy_yo) = 1, 'el ranking devuelve las estrellas');
select pg_temp.ok((select count(*) from public.estrellas) = 1, 'el alumno lee sus estrellas');
select pg_temp.ok((select count(*) from public.canjes) = 1, 'el alumno lee sus canjes');
select pg_temp.falla($$insert into public.estrellas (alumno_id, motivo, referencia) values ('00000000-0000-0000-0000-00000000000b', 'canje', gen_random_uuid())$$, 'el alumno NO se da estrellas');
select pg_temp.falla($$insert into public.canjes (alumno_id, premio, puntos) values ('00000000-0000-0000-0000-00000000000b', 'vip_1500', 1500)$$, 'el alumno NO crea canjes a mano');
select pg_temp.falla($$update public.canjes set estado = 'aprobado'$$, 'el alumno NO aprueba su canje');

-- Rechazado: el saldo vuelve entero. Aprobado: se gasta
select pg_temp.yo_mismo();
update public.canjes set estado = 'rechazado' where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mi_saldo() = 3000, 'canje rechazado: el saldo vuelve entero');
select pg_temp.yo_mismo();
update public.canjes set estado = 'aprobado' where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mi_saldo() = 0, 'canje aprobado: el saldo se gasta');

-- Otro alumno no ve nada del primero; el equipo lo ve todo
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.estrellas) = 0, 'un alumno NO lee las estrellas de otro');
select pg_temp.ok((select count(*) from public.canjes) = 0, 'un alumno NO lee los canjes de otro');
select pg_temp.ok(public.mi_saldo() = 0, 'sin puntos ni canjes, saldo 0');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.canjes where alumno_id = '00000000-0000-0000-0000-00000000000b') = 1, 'el equipo lee todos los canjes');
select pg_temp.ok((select count(*) from public.estrellas where alumno_id = '00000000-0000-0000-0000-00000000000b') = 1, 'el equipo lee todas las estrellas');

select pg_temp.yo_mismo();
select pg_temp.ok(not has_function_privilege('anon', 'public.mi_saldo()', 'execute'), 'sin sesión NO hay saldo (permiso)');
select pg_temp.ok(has_function_privilege('authenticated', 'public.mi_saldo()', 'execute'), 'con sesión sí hay saldo (permiso)');
select pg_temp.ok(not has_function_privilege('anon', 'public.ranking(text)', 'execute'), 'sin sesión NO hay ranking (permiso)');
select pg_temp.ok(not has_table_privilege('anon', 'public.canjes', 'select'), 'anon NO lee canjes');
select pg_temp.ok(not has_table_privilege('authenticated', 'public.canjes', 'insert'), 'authenticated NO inserta canjes');

select 'RLS puntos v2: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

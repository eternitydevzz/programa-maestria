-- Carreras (mejora 17, contrato C6, 1 dic). Se juega de verdad contra las funciones: superar suma los puntos de su nivel,
-- un fallo o el tiempo es GAME OVER con 3 min de espera, una rotación incompleta no se juega (P9), la correcta nunca le
-- llega al alumno y, con la sección oculta, solo el equipo y las cuentas de prueba pueden jugar.
-- Ojo: nunca se llama por SQL a una función sin permiso de ejecución (en la imagen local tumba Postgres; 31 oct).
\ir _comun.sql

-- Como falla(), pero comprueba que el error es el esperado (para distinguir «espera» de «sin_preguntas», etc.)
create or replace function pg_temp.falla_con(sentencia text, codigo text, nombre text) returns void language plpgsql as $$
begin
  begin
    execute sentencia;
  exception when others then
    if sqlerrm <> codigo then raise exception 'FALLA (error % en vez de %): %', sqlerrm, codigo, nombre; end if;
    insert into resultados (prueba) values (nombre);
    return;
  end;
  raise exception 'FALLA (debía dar error): %', nombre;
end $$;

-- Temporada de prueba 99 (la 1 real llega por migración con sus 360 preguntas), de hoy en Nueva York, y preguntas de Superviviente nivel 1: rotación 1 completa (5) y rotación 2 a medias (4)
insert into public.carreras_temporadas (numero, empieza, termina)
values (99, (now() at time zone 'America/New_York')::date - 1, (now() at time zone 'America/New_York')::date + 58);
insert into public.carreras_preguntas (temporada, modo, nivel, rotacion, orden, p, o, c)
select 99, 'superviviente', 1, r, n, format('Pregunta %s de la rotación %s', n, r), '["buena","mala 1","mala 2","mala 3"]', 0
from generate_series(1, 2) r, generate_series(1, 5) n where not (r = 2 and n = 5);

-- Jugadas: el servidor calcula aquí (sin rol) qué botón es la buena, y el alumno juega con su rol
create temp table jugada (paso serial, partida uuid, idx int, res jsonb);
grant all on jugada to authenticated;
grant usage, select on sequence jugada_paso_seq to authenticated;
create or replace function pg_temp.buena(p_partida uuid) returns int language sql as $$
  select array_position(p.opciones, q.c) - 1 from public.carreras_partidas p join public.carreras_preguntas q on q.id = p.preguntas[p.pregunta]
  where p.id = p_partida $$;
create or replace function pg_temp.ultima() returns uuid language sql as $$ select partida from jugada where partida is not null order by paso desc limit 1 $$;

select pg_temp.ok(not has_table_privilege('authenticated', 'public.carreras_preguntas', 'select'), 'el alumno NO lee las preguntas (ni la correcta)');
select pg_temp.ok(not has_function_privilege('anon', 'public.carrera_estado()', 'execute'), 'sin sesión NO hay Carreras');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.carrera_temporada()', 'execute'), 'carrera_temporada solo por dentro');

-- 1) Estado: temporada 1, 6 niveles, Superviviente 1 listo y Hardcore 1 sin preguntas
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((public.carrera_estado() -> 'temporada' ->> 'numero')::int = 99, 'estado: la temporada de prueba (99) es la de hoy');
select pg_temp.ok(jsonb_array_length(public.carrera_estado() -> 'niveles') = 6, 'estado: 2 modos × 3 niveles');
select pg_temp.ok((select (x ->> 'listo')::boolean and (x ->> 'total')::int = 5 and (x ->> 'puntos')::int = 50 and (x ->> 'segundos')::int = 10
  from jsonb_array_elements(public.carrera_estado() -> 'niveles') x where x ->> 'modo' = 'superviviente' and x ->> 'nivel' = '1'), 'Superviviente 1: 5 preguntas, 50 puntos, 10 s, listo');
select pg_temp.ok((select not (x ->> 'listo')::boolean from jsonb_array_elements(public.carrera_estado() -> 'niveles') x
  where x ->> 'modo' = 'hardcore' and x ->> 'nivel' = '1'), 'Hardcore 1 sin preguntas: no listo');
select pg_temp.falla($$select public.carrera_empezar('hardcore', 1)$$, 'sin preguntas no se empieza (P9)');
select pg_temp.falla($$select public.carrera_empezar('superviviente', 4)$$, 'nivel que no existe NO');

-- 2) Superar el nivel 1: 5 bien → +50 puntos una sola vez, con la partida como referencia
insert into jugada (partida, res) select (x ->> 'partida')::uuid, x from public.carrera_empezar('superviviente', 1) x;
select pg_temp.ok((select not (res -> 'pregunta' ? 'c') and jsonb_array_length(res -> 'pregunta' -> 'o') = 4 and (res -> 'pregunta' ->> 'n')::int = 1
  from jugada order by paso desc limit 1), 'la pregunta llega sin la correcta y con 4 opciones');
select pg_temp.falla($$insert into public.carreras_partidas (alumno_id, temporada, modo, nivel, rotacion, preguntas, opciones) values ('00000000-0000-0000-0000-00000000000b', 1, 'superviviente', 1, 1, '{}', '{0,1,2,3}')$$, 'el alumno NO crea partidas a mano');
select pg_temp.falla($$update public.carreras_partidas set estado = 'superada'$$, 'el alumno NO se da una partida por superada');
create or replace function pg_temp.responder_bien() returns void language plpgsql as $$
declare v uuid := pg_temp.ultima(); i int;
begin
  perform pg_temp.yo_mismo(); i := pg_temp.buena(v);
  perform pg_temp.como('00000000-0000-0000-0000-00000000000b');
  insert into jugada (partida, idx, res) values (v, i, public.carrera_responder(v, i));
end $$;
select pg_temp.responder_bien();
select pg_temp.responder_bien();
select pg_temp.responder_bien();
select pg_temp.responder_bien();
select pg_temp.ok((select res ->> 'resultado' = 'siguiente' and (res -> 'pregunta' ->> 'n')::int = 5 from jugada order by paso desc limit 1), '4 bien → pasa a la 5');
select pg_temp.responder_bien();
select pg_temp.ok((select res ->> 'resultado' = 'superada' and (res ->> 'puntos')::int = 50 from jugada order by paso desc limit 1), 'la 5 bien → superada, +50');
select pg_temp.ok((select count(*) = 1 and sum(puntos) = 50 from public.puntos where motivo = 'carrera'), 'los 50 puntos están en sus puntos');
select pg_temp.falla($$select public.carrera_responder(pg_temp.ultima(), 0)$$, 'una partida terminada NO admite más respuestas');

-- 2b) Como mucho 1 nivel superado por semana en total (2 dic): ni otro nivel ni el otro modo
select pg_temp.ok((public.carrera_estado() ->> 'semana_completada')::boolean and (public.carrera_estado() ->> 'hoy_quedan')::int = 0, 'el estado dice que la carrera de la semana ya está hecha');
select pg_temp.falla_con($$select public.carrera_empezar('superviviente', 2)$$, 'limite_semanal', 'tras superar un nivel, NO se juega otro esa semana');
select pg_temp.falla_con($$select public.carrera_empezar('hardcore', 1)$$, 'limite_semanal', 'ni en el otro modo');
-- (para seguir probando lo demás, esa superada pasa a la semana anterior)
select pg_temp.yo_mismo();
update public.carreras_partidas set terminada_en = terminada_en - interval '8 days' where alumno_id = '00000000-0000-0000-0000-00000000000b' and estado = 'superada';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');

-- 3) Rotación 2 a medias: no se juega (no repite la rotación 1)
select pg_temp.falla($$select public.carrera_empezar('superviviente', 1)$$, 'rotación 2 incompleta: no se empieza (P9)');

-- 4) Rotación 2 completa: un fallo es GAME OVER, sin decir cuál era la buena, y obliga a esperar 3 min
select pg_temp.yo_mismo();
insert into public.carreras_preguntas (temporada, modo, nivel, rotacion, orden, p, o, c) values (99, 'superviviente', 1, 2, 5, 'Pregunta 5 de la rotación 2', '["buena","mala 1","mala 2","mala 3"]', 0);
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into jugada (partida, res) select (x ->> 'partida')::uuid, x from public.carrera_empezar('superviviente', 1) x;
select pg_temp.yo_mismo();
select pg_temp.ok((select rotacion = 2 from public.carreras_partidas where id = pg_temp.ultima()), 'la segunda vez juega la rotación 2');
insert into jugada (partida, idx) values (pg_temp.ultima(), (pg_temp.buena(pg_temp.ultima()) + 1) % 4);
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into jugada (partida, res) select pg_temp.ultima(), public.carrera_responder(pg_temp.ultima(), (select idx from jugada order by paso desc limit 1));
select pg_temp.ok((select res ->> 'resultado' = 'game_over' and res ->> 'motivo' = 'fallo' and not (res ? 'correcta') from jugada order by paso desc limit 1), 'una mal → GAME OVER (fallo), sin la correcta');
select pg_temp.ok((select (x ->> 'superadas')::int = 1 and x ->> 'espera_hasta' is not null from jsonb_array_elements(public.carrera_estado() -> 'niveles') x
  where x ->> 'modo' = 'superviviente' and x ->> 'nivel' = '1'), 'perder no gasta (sigue 1 superada) y hay espera');
select pg_temp.falla($$select public.carrera_empezar('superviviente', 1)$$, 'durante los 3 min de espera NO se empieza');
-- Cierre del agujero (2 dic): la espera vale para TODOS los niveles, no solo para el que perdió
select pg_temp.falla_con($$select public.carrera_empezar('superviviente', 2)$$, 'espera', 'tras perder en un nivel, esperar también en OTRO nivel');
select pg_temp.ok((select bool_and(x ->> 'espera_hasta' is not null) from jsonb_array_elements(public.carrera_estado() -> 'niveles') x), 'el estado marca la espera en todos los niveles');

-- 5) Fuera de tiempo: GAME OVER aunque la respuesta sea buena
select pg_temp.yo_mismo();
update public.carreras_partidas set terminada_en = now() - interval '4 minutes' where alumno_id = '00000000-0000-0000-0000-00000000000b' and estado = 'perdida';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into jugada (partida, res) select (x ->> 'partida')::uuid, x from public.carrera_empezar('superviviente', 1) x;
select pg_temp.yo_mismo();
update public.carreras_partidas set enviada_en = now() - interval '12 seconds' where id = pg_temp.ultima();
insert into jugada (partida, idx) values (pg_temp.ultima(), pg_temp.buena(pg_temp.ultima()));
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into jugada (partida, res) select pg_temp.ultima(), public.carrera_responder(pg_temp.ultima(), (select idx from jugada order by paso desc limit 1));
select pg_temp.ok((select res ->> 'resultado' = 'game_over' and res ->> 'motivo' = 'tiempo' from jugada order by paso desc limit 1), '12 s para una de 10 s → GAME OVER (tiempo), aunque sea la buena');

-- 5b) Como mucho 3 partidas al día entre todos los niveles (ya lleva 3 hoy)
select pg_temp.yo_mismo();
update public.carreras_partidas set terminada_en = now() - interval '4 minutes' where alumno_id = '00000000-0000-0000-0000-00000000000b' and estado = 'perdida';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((public.carrera_estado() ->> 'hoy_quedan')::int = 0, 'el estado dice que hoy no quedan partidas');
select pg_temp.falla_con($$select public.carrera_empezar('superviviente', 1)$$, 'limite_diario', 'la 4.ª partida del día NO se empieza');

-- 6) Otro alumno no ve las partidas del primero; el equipo sí
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.carreras_partidas where alumno_id = '00000000-0000-0000-0000-00000000000b') = 0, 'un alumno NO ve las partidas de otro');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.carreras_partidas where alumno_id = '00000000-0000-0000-0000-00000000000b') = 3, 'el equipo ve las partidas');

-- 7) Sección oculta (migración 202612011400): un alumno real NO juega; abierta, sí
select pg_temp.yo_mismo();
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'real-carreras@ejemplo.com');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta, acceso_hasta)
values ('00000000-0000-0000-0000-0000000000c1', 'Real Carreras', 'real-carreras@ejemplo.com', 'alumno', 'membresia', 'activo', 'manual', false, now(), null);
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select pg_temp.ok(public.carrera_estado() is null, 'sección oculta: un alumno real NO ve Carreras');
select pg_temp.falla($$select public.carrera_empezar('superviviente', 1)$$, 'sección oculta: un alumno real NO juega');
select pg_temp.yo_mismo();
update public.ajustes set valor = valor || '{"carreras": {"oculta": false}}' where clave = 'secciones';
select pg_temp.como('00000000-0000-0000-0000-0000000000c1');
select pg_temp.ok(public.carrera_estado() is not null, 'sección abierta: el Club juega (D17)');

select pg_temp.yo_mismo();
select 'RLS carreras: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

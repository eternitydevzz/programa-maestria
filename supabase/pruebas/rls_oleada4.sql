-- Oleada 4 (2 dic): bolsa de trabajo, canjes, buzón y mentores (contratos C9 y C10).
\ir _comun.sql

-- Un admin y un mentor de prueba; las 4 secciones abiertas (en producción empiezan ocultas)
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'admin@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-0000000000a1', 'Admin Prueba', 'admin@test.dev', 'admin', null, 'activo', 'manual', true, now());
update public.ajustes set valor = valor || '{"bolsa": {"oculta": false}, "canjear": {"oculta": false}, "buzon": {"oculta": false}, "mentor": {"oculta": false}}'::jsonb where clave = 'secciones';
insert into public.mentores (id, nombre, perfil_id, activo, orden) values
  ('20000000-0000-4000-8000-000000000001', 'Admin', '00000000-0000-0000-0000-0000000000a1', true, 1),
  ('20000000-0000-4000-8000-000000000002', 'Próximamente', null, false, 2);

-- ---------- Bolsa ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.guardar_oferta('{"titulo": "X", "fases": [{"nombre": "Todo", "puntos": 800}]}')$$, 'un alumno NO crea ofertas');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.falla($$select public.guardar_oferta('{"titulo": "Mal", "fases": [{"nombre": "Una", "puntos": 500}]}')$$, 'fases que no suman 800 NO');
create temp table o as select public.guardar_oferta('{"titulo": "Creador de apps", "subtitulo": "Sub", "info": "Info",
  "fases": [{"nombre": "Propuesta", "puntos": 200}, {"nombre": "Entrega", "puntos": 600}]}') as id;
grant select on o to authenticated;
select pg_temp.ok((select count(*) from public.bolsa_fases where oferta_id = (select id from o)) = 2, 'el admin crea una oferta con 2 fases que suman 800');

-- El Club (a) no ve la bolsa (solo programa completo)
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.bolsa_ofertas) = 0, 'el Club NO ve las ofertas');
select pg_temp.falla($$insert into public.bolsa_postulaciones (oferta_id, alumno_id, mensaje, portafolio) values ((select id from o), '00000000-0000-0000-0000-00000000000a', 'Quiero participar', 'https://a.dev')$$, 'el Club NO se postula');

-- El completo (b) se postula y marca la fase 1
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.bolsa_ofertas) = 1, 'el completo ve la oferta');
select pg_temp.falla($$insert into public.bolsa_postulaciones (oferta_id, alumno_id, mensaje, portafolio) values ((select id from o), '00000000-0000-0000-0000-00000000000b', 'Quiero participar', 'javascript:x')$$, 'portafolio que no es https NO');
insert into public.bolsa_postulaciones (oferta_id, alumno_id, mensaje, portafolio) values ((select id from o), '00000000-0000-0000-0000-00000000000b', 'Quiero participar', 'https://b.dev');
create temp table pf as select p.id as post, (select id from public.bolsa_fases where oferta_id = (select id from o) and orden = 1) as f1,
  (select id from public.bolsa_fases where oferta_id = (select id from o) and orden = 2) as f2 from public.bolsa_postulaciones p;
grant select on pf to authenticated;
insert into public.bolsa_fases_alumno (postulacion_id, fase_id, estado) values ((select post from pf), (select f1 from pf), 'hecha');
select pg_temp.falla($$insert into public.bolsa_fases_alumno (postulacion_id, fase_id, estado) values ((select post from pf), (select f2 from pf), 'aprobada')$$, 'el alumno NO se aprueba una fase');
select pg_temp.falla($$select public.revisar_fase((select post from pf), (select f1 from pf), true)$$, 'el alumno NO revisa fases');
update public.bolsa_fases_alumno set estado = 'aprobada';   -- RLS: no toca ninguna fila (solo se re-marca una devuelta)
select pg_temp.ok((select estado from public.bolsa_fases_alumno where fase_id = (select f1 from pf)) = 'hecha', 'el alumno NO cambia una fase a aprobada');

-- El admin aprueba la 1 (200 puntos) y devuelve la 2 cuando la marca; al aprobar la 2, ⭐
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select public.revisar_fase((select post from pf), (select f1 from pf), true);
select pg_temp.yo_mismo();
select pg_temp.ok((select puntos from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'bolsa_fase') = 200, 'fase aprobada: +200 puntos');
select pg_temp.ok((select count(*) from public.estrellas where alumno_id = '00000000-0000-0000-0000-00000000000b') = 0, 'sin terminar la oferta, sin estrella');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.bolsa_fases_alumno (postulacion_id, fase_id, estado) values ((select post from pf), (select f2 from pf), 'hecha');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select public.revisar_fase((select post from pf), (select f2 from pf), false);
select pg_temp.falla($$select public.revisar_fase((select post from pf), (select f2 from pf), true)$$, 'NO se aprueba una fase devuelta sin volver a marcarla');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
update public.bolsa_fases_alumno set estado = 'hecha', revisado_por = null where fase_id = (select f2 from pf);
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select public.revisar_fase((select post from pf), (select f2 from pf), true);
select pg_temp.falla($$select public.guardar_oferta(jsonb_build_object('id', (select id from o), 'titulo', 'Creador de apps', 'fases', '[{"nombre": "Todo", "puntos": 800}]'::jsonb))$$, 'con postulaciones, las fases NO cambian');
select pg_temp.yo_mismo();
select pg_temp.ok((select sum(puntos) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'bolsa_fase') = 800, 'oferta terminada: 800 puntos en total');
select pg_temp.ok((select count(*) from public.estrellas where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'bolsa') = 1, 'oferta terminada: ⭐ 1');

-- ---------- Canjes ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
create temp table s0 as select public.mi_saldo() as saldo;   -- lo que tenga b hasta aquí (800 de la bolsa y lo de _comun)
grant select on s0 to authenticated;
select pg_temp.yo_mismo();
-- Le faltan puntos para llegar justo a 3.000 de saldo
insert into public.puntos (alumno_id, motivo, referencia, puntos) select '00000000-0000-0000-0000-00000000000b', 'test', gen_random_uuid(), 2999 - saldo from s0 where saldo < 2999;
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mi_saldo() = 2999 or (select saldo from s0) >= 2999, 'saldo preparado');
select pg_temp.falla($$select public.canjear('max_3000', null)$$, 'sin saldo suficiente NO se canjea');
select pg_temp.yo_mismo();
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-00000000000b', 'test', gen_random_uuid(), 1);
create temp table ganados as select sum(puntos) as total from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.canjear('pro_club_2000', null)$$, 'el premio de 2.000 pide elegir Claude Pro o Club');
select pg_temp.falla($$select public.canjear('premio_falso', null)$$, 'premio desconocido NO');
create temp table cj as select public.canjear('max_3000', null) as id;
grant select on cj to authenticated;
select pg_temp.ok(public.mi_saldo() = 0, 'el canje resta del saldo (3.000 → 0)');
select pg_temp.falla($$select public.canjear('vip_1500', null)$$, 'con el saldo gastado NO canjea otra vez');
select pg_temp.falla($$select public.revisar_canje((select id from cj), true)$$, 'el alumno NO aprueba su canje');
select pg_temp.falla($$insert into public.canjes (alumno_id, premio, puntos) values ('00000000-0000-0000-0000-00000000000b', 'vip_1500', 1)$$, 'el alumno NO escribe canjes a mano');
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.notificaciones where alumno_id = '00000000-0000-0000-0000-0000000000a1' and tipo = 'canje') = 1, 'el canje avisa al admin');
select pg_temp.ok((select sum(puntos) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b') = (select total from ganados), 'canjear NO baja los puntos ganados');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select public.revisar_canje((select id from cj), false);
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(public.mi_saldo() = 3000, 'canje rechazado: vuelve el saldo');
create temp table cj2 as select public.canjear('vip_1500', null) as id;
grant select on cj2 to authenticated;
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select public.revisar_canje((select id from cj2), true);
select pg_temp.falla($$select public.revisar_canje((select id from cj2), true)$$, 'un canje NO se revisa dos veces');
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.estrellas where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'canje') = 1, 'canje aprobado: ⭐ 1');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.canjes) = 0, 'otro alumno NO ve canjes ajenos');

-- ---------- Buzón ----------
insert into public.buzon_propuestas (alumno_id, titulo, texto) values ('00000000-0000-0000-0000-00000000000a', 'Modo oscuro en la app', 'Por favor');
select pg_temp.falla($$insert into public.buzon_propuestas (alumno_id, titulo, estado) values ('00000000-0000-0000-0000-00000000000a', 'Ya hecha', 'hecha')$$, 'el alumno NO crea propuestas ya hechas');
select pg_temp.falla($$insert into public.buzon_propuestas (alumno_id, titulo) values ('00000000-0000-0000-0000-00000000000b', 'Por otro')$$, 'NO propone a nombre de otro');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.buzon_votos (propuesta_id, alumno_id) select id, '00000000-0000-0000-0000-00000000000b' from public.buzon_propuestas;
select pg_temp.falla($$insert into public.buzon_votos (propuesta_id, alumno_id) select id, '00000000-0000-0000-0000-00000000000b' from public.buzon_propuestas$$, 'NO vota dos veces');
select pg_temp.ok((select votos from public.buzon_lista() limit 1) = 1 and (select autor from public.buzon_lista() limit 1) = 'Club H.', 'la lista da votos y el nombre corto del autor');
update public.buzon_propuestas set estado = 'hecha';
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select estado from public.buzon_propuestas limit 1) = 'nueva', 'el alumno NO cambia el estado');
update public.buzon_propuestas set estado = 'en_marcha';
select pg_temp.ok((select estado from public.buzon_propuestas limit 1) = 'en_marcha', 'el equipo cambia el estado');

-- ---------- Mentores ----------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-4000-8000-000000000001', true, 'Hola')$$, 'el Club NO escribe al mentor');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-4000-8000-000000000001', true, 'Hola, tengo una duda');
select pg_temp.falla($$insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-4000-8000-000000000002', true, 'Hola')$$, 'NO escribe a un mentor «Próximamente»');
select pg_temp.falla($$insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-4000-8000-000000000001', false, 'Soy el mentor')$$, 'el alumno NO se hace pasar por el mentor');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.mentor_mensajes) = 0, 'otro del equipo NO lee chats que no son suyos');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from public.mentor_mensajes) = 1, 'el mentor lee su chat');
insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000b', '20000000-0000-4000-8000-000000000001', false, 'Claro, dime');
select pg_temp.falla($$insert into public.mentor_mensajes (alumno_id, mentor_id, de_alumno, texto) values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-4000-8000-000000000001', false, 'Hola')$$, 'el mentor NO abre chats a quien no le escribió');
select public.leer_chat('00000000-0000-0000-0000-00000000000b', '20000000-0000-4000-8000-000000000001');
select pg_temp.ok((select leido from public.mentor_mensajes where de_alumno) and not (select leido from public.mentor_mensajes where not de_alumno), 'el mentor marca leído lo que recibió, no lo suyo');
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.notificaciones where alumno_id = '00000000-0000-0000-0000-00000000000b' and tipo = 'mentor') = 1, 'la respuesta avisa al alumno');

select 'RLS oleada 4: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

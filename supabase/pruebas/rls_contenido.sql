-- Pruebas de RLS del área de contenido e IA (Agente A). A1 (Fase 3 · entrega 3): las faq[] de «Generar con IA» en
-- respuestas_guardadas con reemplazar_faq_ia(). Si una comprobación falla lanza un error con su nombre; si termina con
-- «… comprobaciones OK», todo pasó. Ojo: no se llama a funciones como anon por SQL (en la imagen local tumba Postgres,
-- plan §9 Fase 3, riesgos de la entrega 1); sin sesión solo se prueba la lectura.
\ir _comun.sql

-- Lo que ya había (escrito como el servidor): una publicada ia_clase y una del equipo en M01-01, y un borrador ia_clase en M01-08
insert into public.respuestas_guardadas (pregunta, respuesta, clase_id, origen, estado) values
  ('RLS publicada IA', 'r', (select m01_01 from ids), 'ia_clase', 'publicada'),
  ('RLS del equipo',   'r', (select m01_01 from ids), 'equipo',   'borrador'),
  ('RLS otra clase',   'r', (select m01_08 from ids), 'ia_clase', 'borrador');

-- Editor --------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(public.reemplazar_faq_ia((select m01_01 from ids), '[{"pregunta":"RLS ¿Uno?","respuesta":"Sí."},{"pregunta":"RLS ¿Dos?","respuesta":"También."}]') = 2,
  'el editor guarda las faq de la IA (devuelve cuántas)');
select pg_temp.ok((select count(*) from public.respuestas_guardadas r join public.clases c on c.id = r.clase_id
                   where r.clase_id = (select m01_01 from ids) and r.pregunta like 'RLS ¿%' and r.origen = 'ia_clase' and r.estado = 'borrador'
                     and r.modulo_id = c.modulo_id and r.actualizada_por = '00000000-0000-0000-0000-00000000000d') = 2,
  'quedan en borrador, con origen ia_clase, su módulo y quién las guardó');
-- (cada llamada en su propia sentencia: dentro de una misma sentencia, la consulta no ve lo que cambió la función)
select pg_temp.ok(public.reemplazar_faq_ia((select m01_01 from ids), '[{"pregunta":"RLS ¿Tres?","respuesta":"Nueva."}]') = 1, 'al volver a aceptar devuelve las nuevas');
select pg_temp.ok((select array_agg(pregunta) from public.respuestas_guardadas where clase_id = (select m01_01 from ids) and origen = 'ia_clase' and estado = 'borrador') = '{"RLS ¿Tres?"}',
  'al volver a aceptar, SUSTITUYE los borradores IA de la clase (no se suman)');
select pg_temp.ok(exists (select 1 from public.respuestas_guardadas where pregunta = 'RLS publicada IA')
  and exists (select 1 from public.respuestas_guardadas where pregunta = 'RLS del equipo'),
  'nunca toca las publicadas ni las del equipo');
select pg_temp.ok(exists (select 1 from public.respuestas_guardadas where pregunta = 'RLS otra clase'), 'nunca toca los borradores IA de otra clase');
select pg_temp.ok(public.reemplazar_faq_ia((select m01_01 from ids), '[]') = 0, 'una lista vacía devuelve 0');
select pg_temp.ok(not exists (select 1 from public.respuestas_guardadas where clase_id = (select m01_01 from ids) and origen = 'ia_clase' and estado = 'borrador'),
  'una lista vacía deja la clase sin borradores IA');
select pg_temp.falla($$select public.reemplazar_faq_ia((select m01_01 from ids), '[{"pregunta":" ","respuesta":"x"}]')$$, 'una pregunta vacía da error');
select pg_temp.falla($$select public.reemplazar_faq_ia((select m01_01 from ids), (select jsonb_agg(jsonb_build_object('pregunta','p'||g,'respuesta','r')) from generate_series(1,11) g))$$, 'más de 10 preguntas da error');
select pg_temp.falla($$select public.reemplazar_faq_ia((select m01_01 from ids), '{"pregunta":"x"}')$$, 'algo que no es una lista da error');
select pg_temp.falla($$select public.reemplazar_faq_ia('00000000-0000-0000-0000-0000000000ff', '[]')$$, 'una clase que no existe da error');
select pg_temp.falla($$insert into public.respuestas_guardadas (pregunta, respuesta, origen) values ('x','y','ia')$$, 'un origen que no existe da error');
select public.reemplazar_faq_ia((select m01_01 from ids), '[{"pregunta":"RLS ¿Para el alumno?","respuesta":"No la ve."}]');

-- Alumnos -------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select public.reemplazar_faq_ia((select m01_01 from ids), '[]')$$, 'el alumno del Club NO puede sustituir las faq de la IA');
select pg_temp.ok(not exists (select 1 from public.respuestas_guardadas), 'el alumno del Club NO lee las faq en borrador');
select pg_temp.falla($$insert into public.respuestas_guardadas (pregunta, respuesta, clase_id, origen) values ('x','y',(select m01_01 from ids),'ia_clase')$$, 'el alumno del Club NO puede crear faq');
delete from public.respuestas_guardadas where clase_id = (select m01_01 from ids);
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.reemplazar_faq_ia((select m01_01 from ids), '[]')$$, 'el alumno del completo NO puede sustituir las faq de la IA');
select pg_temp.ok(not exists (select 1 from public.respuestas_guardadas), 'el alumno del completo NO lee las faq en borrador');
update public.respuestas_guardadas set estado = 'publicada' where clase_id = (select m01_01 from ids);
select pg_temp.yo_mismo();
select pg_temp.ok(exists (select 1 from public.respuestas_guardadas where pregunta = 'RLS ¿Para el alumno?' and estado = 'borrador'),
  'lo que intentan borrar o publicar los alumnos no cambia nada');

-- Sin sesión (solo lectura) -------------------------------------------------------------------
set local role anon;
select pg_temp.ok(not exists (select 1 from public.respuestas_guardadas), 'sin sesión no se leen las faq');
reset role;

-- =============================================================================================
-- A2 (Fase 3 · entrega 4): clase destacada de Inicio y «Publicar módulo completo»
-- (cada llamada que cambia algo va en su propia sentencia: dentro de una sentencia la consulta no ve el cambio)
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000010', 'admin-rls@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta) values
  ('00000000-0000-0000-0000-000000000010', 'Admin RLS', 'admin-rls@test.dev', 'admin', null, 'activo', 'manual', true, now());
insert into public.ajustes (clave, valor) values ('clase_destacada', jsonb_build_object('clase_id', (select m01_08 from ids)))
  on conflict (clave) do update set valor = excluded.valor;

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(public.clase_destacada() = (select m01_08 from ids), 'el alumno del Club recibe el id de la destacada (Inicio decide si le toca verla)');
select pg_temp.ok(not exists (select 1 from public.ajustes), 'el alumno sigue sin leer ajustes (la política no cambia)');

select pg_temp.como('00000000-0000-0000-0000-00000000000d');
update public.ajustes set valor = jsonb_build_object('clase_id', (select m01_01 from ids)) where clave = 'clase_destacada';
select pg_temp.ok(public.clase_destacada() = (select m01_08 from ids), 'el editor NO puede cambiar la destacada (solo el admin)');

select pg_temp.como('00000000-0000-0000-0000-000000000010');
update public.ajustes set valor = jsonb_build_object('clase_id', (select m01_01 from ids)) where clave = 'clase_destacada';
select pg_temp.ok(public.clase_destacada() = (select m01_01 from ids), 'el admin cambia la destacada');
update public.ajustes set valor = '{"clase_id":"no-es-un-id"}' where clave = 'clase_destacada';
select pg_temp.ok(public.clase_destacada() is null, 'un valor raro en ajustes = sin destacada (sale la de por defecto)');

-- Un módulo en borrador con 2 clases en borrador (M02), y una clase en borrador de otro módulo (M03)
select pg_temp.yo_mismo();
update public.modulos set estado = 'borrador' where codigo = 'M02';
update public.clases set estado = 'borrador' where id in (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M02' order by c.orden limit 2);
update public.clases set estado = 'borrador' where id = (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M03' order by c.orden limit 1);
create temp table publicado (r jsonb);
grant all on publicado to authenticated;

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select public.publicar_modulo((select id from public.modulos where codigo = 'M02'))$$, 'el alumno NO puede publicar un módulo');

select pg_temp.como('00000000-0000-0000-0000-00000000000d');
insert into publicado select public.publicar_modulo((select id from public.modulos where codigo = 'M02'));
select pg_temp.ok((select jsonb_array_length(r->'clases') = 2 and (r->>'modulo_estaba_en_borrador')::boolean from publicado), 'el editor publica el módulo: devuelve sus 2 clases y que estaba en borrador');
select pg_temp.ok((select estado from public.modulos where codigo = 'M02') = 'publicada'
  and not exists (select 1 from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M02' and c.estado = 'borrador'),
  'el módulo y todas sus clases quedan publicados');
select pg_temp.ok(exists (select 1 from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M03' and c.estado = 'borrador'), 'no toca las clases de otro módulo');
select pg_temp.falla($$select public.publicar_modulo('00000000-0000-0000-0000-0000000000ff')$$, 'un módulo que no existe da error');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select public.deshacer_publicar_modulo((select id from public.modulos where codigo = 'M02'), '{}', true)$$, 'el alumno NO puede deshacer');

select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok(public.deshacer_publicar_modulo((select id from public.modulos where codigo = 'M02'),
  (select array(select jsonb_array_elements_text(r->'clases')::uuid) from publicado), true) = 2, '«Deshacer» vuelve a borrador las 2 clases que se publicaron');
select pg_temp.ok((select estado from public.modulos where codigo = 'M02') = 'borrador'
  and (select count(*) from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M02' and c.estado = 'borrador') = 2,
  '…y el módulo vuelve a borrador, sin tocar las otras clases');
select pg_temp.ok(public.deshacer_publicar_modulo((select id from public.modulos where codigo = 'M02'),
  array[(select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M03' order by c.orden offset 1 limit 1)], false) = 0,
  '«Deshacer» no toca una clase de otro módulo aunque se la pasen');
select pg_temp.yo_mismo();

-- =============================================================================================
-- A3a (Fase 6 · Maestro): respuestas guardadas según el plan y el drip, usos del día y 👍 / 👎
-- (cada llamada que cambia algo en su propia sentencia)
select pg_temp.yo_mismo();
insert into public.respuestas_guardadas (pregunta, variantes, respuesta, clase_id, origen, estado) values
  ('¿Cómo creo mi primera app con IA paso a paso?', array['¿Qué necesito para montar una aplicación sin saber programar?', '¿Cuál es el primer paso para crear algo con inteligencia artificial?', 'Explícame cómo arrancar un proyecto de software con Claude'],
   'R abierta', (select m01_01 from ids), 'equipo', 'publicada'),
  ('¿Cuál es el truco secreto del episodio del completo?', '{}', 'R solo completo', (select m01_08 from ids), 'equipo', 'publicada'),
  ('¿Qué reglas tiene el pacto del alumno del programa?', '{}', 'R semana 2', (select m02_01 from ids), 'equipo', 'publicada'),
  ('¿Esta pregunta está todavía en borrador sin publicar?', '{}', 'R borrador', (select m01_01 from ids), 'ia_clase', 'borrador');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select respuesta from public.buscar_respuesta_guardada('como creo mi primera app con ia paso a paso')) = 'R abierta', 'Maestro: el Club encuentra una respuesta guardada de una clase abierta (sin tildes ni signos)');
select pg_temp.ok((select respuesta from public.buscar_respuesta_guardada('¿Qué necesito para montar una aplicación sin saber programar?')) = 'R abierta', 'Maestro: con variantes, una variante también la encuentra (cada frase se compara sola; 3 nov)');
select pg_temp.ok(not exists (select 1 from public.buscar_respuesta_guardada('¿Cuál es el truco secreto del episodio del completo?')), 'Maestro: al Club NO le sale una respuesta de un episodio «solo completo»');
select pg_temp.ok(not exists (select 1 from public.buscar_respuesta_guardada('¿Qué reglas tiene el pacto del alumno del programa?')), 'Maestro: al Club NO le sale una respuesta de un módulo que aún no se le ha abierto');
select pg_temp.ok(not exists (select 1 from public.buscar_respuesta_guardada('¿Esta pregunta está todavía en borrador sin publicar?')), 'Maestro: un borrador no sale');
select pg_temp.ok(not exists (select 1 from public.buscar_respuesta_guardada('xyz qwerty zzz')), 'Maestro: una pregunta que no se parece a nada no saca respuesta (umbral)');
select pg_temp.ok((select limite from public.usos_maestro_hoy()) = 2 and (select usados from public.usos_maestro_hoy()) = 0, 'Maestro: el Club tiene 2 usos de IA al día y lleva 0');
select pg_temp.ok(public.consumir_mensaje_maestro() = 1, 'Maestro: el 1.º uso del Club deja 1');
select pg_temp.ok(public.consumir_mensaje_maestro() = 0, 'Maestro: el 2.º deja 0');
select pg_temp.ok(public.consumir_mensaje_maestro() = -1, 'Maestro: el 3.º del día se rechaza (-1)');
select pg_temp.ok((select usados from public.usos_maestro_hoy()) = 2, 'Maestro: el rechazado no cuenta (siguen 2 usados)');
-- Si Claude falla, el servidor devuelve el uso. Que el alumno no pueda llamarla se mira en rls_seguridad.sql con
-- has_function_privilege: llamarla por SQL sin permiso tumba el Postgres de la imagen local (archivo §, 1415).
select pg_temp.yo_mismo();
select public.devolver_mensaje_maestro('00000000-0000-0000-0000-00000000000a');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select usados from public.usos_maestro_hoy()) = 1, 'Maestro: si Claude falla, el servidor devuelve el uso (queda 1 usado)');
select pg_temp.ok(public.consumir_mensaje_maestro() = 0, 'Maestro: el uso devuelto se puede volver a gastar');
select pg_temp.ok((select respuesta from public.buscar_respuesta_guardada('como creo mi primera app con ia paso a paso')) = 'R abierta', 'Maestro: con los usos gastados, las respuestas guardadas siguen saliendo');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select respuesta from public.buscar_respuesta_guardada('¿Cuál es el truco secreto del episodio del completo?')) = 'R solo completo', 'Maestro: al completo sí le sale la del episodio «solo completo»');
select pg_temp.ok(public.consumir_mensaje_maestro() = 9, 'Maestro: el completo tiene 10 al día (el 1.º deja 9)');
select pg_temp.yo_mismo();
select public.devolver_mensaje_maestro('00000000-0000-0000-0000-00000000000b');
select public.devolver_mensaje_maestro('00000000-0000-0000-0000-00000000000b');
select public.devolver_mensaje_maestro('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select mensajes from public.uso_maestro where alumno_id = '00000000-0000-0000-0000-00000000000b' and dia = public.hoy_de(alumno_id)) = 0, 'Maestro: devolver dos veces no baja de 0 usos');
select pg_temp.ok(not exists (select 1 from public.uso_maestro where alumno_id = '00000000-0000-0000-0000-00000000000d'), 'Maestro: devolver a quien no gastó hoy no crea nada');

select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.falla($$select public.consumir_mensaje_maestro()$$, 'Maestro: un alumno pausado no puede gastar usos');
select pg_temp.ok(not exists (select 1 from public.buscar_respuesta_guardada('como creo mi primera app con ia paso a paso')), 'Maestro: un alumno pausado no recibe respuestas guardadas');

-- 👍 / 👎
select pg_temp.yo_mismo();
insert into public.preguntas_maestro (id, alumno_id, pregunta, fuente, respuesta_guardada_id) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'p', 'texto', (select id from public.respuestas_guardadas where respuesta = 'R abierta'));
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$select public.valorar_respuesta('00000000-0000-0000-0000-0000000000a1', true)$$, 'Maestro: nadie puede votar la pregunta de otro');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select public.valorar_respuesta('00000000-0000-0000-0000-0000000000a1', true);
select pg_temp.yo_mismo();
select pg_temp.ok((select util_si from public.respuestas_guardadas where respuesta = 'R abierta') = 1
  and (select util from public.preguntas_maestro where id = '00000000-0000-0000-0000-0000000000a1'), 'Maestro: 👍 queda en la pregunta y suma a la respuesta guardada');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select public.valorar_respuesta('00000000-0000-0000-0000-0000000000a1', false);
select pg_temp.yo_mismo();
select pg_temp.ok((select util_si = 0 and util_no = 1 from public.respuestas_guardadas where respuesta = 'R abierta'), 'Maestro: cambiar a 👎 resta el 👍 y suma el 👎');

-- =============================================================================================
-- A3b (Fase 6 · buscador global): buscar() respeta clase_visible, el acceso y los Sistemas del completo
select pg_temp.yo_mismo();
update public.clases_contenido set transcripcion = 'Hoy hablamos del zorroabierto en la clase.' where clase_id = (select m01_01 from ids);
update public.clases_contenido set transcripcion = 'El secreto del zorrocompleto solo para el completo.' where clase_id = (select m01_08 from ids);
update public.clases_contenido set transcripcion = 'El zorrosemana llega en la semana dos.' where clase_id = (select m02_01 from ids);
insert into public.recursos (tipo, slug, titulo, tema, datos) values ('Guía rápida', 'prueba-zorrobiblioteca', 'Guía zorrobiblioteca de prueba', 'Prueba', '{}');
-- Las clases en vídeo de la Biblioteca se quitaron (Cristian, 3 nov): tampoco salen en el buscador
insert into public.recursos (tipo, slug, titulo, tema, datos) values ('Clase', 'prueba-zorrovideo', 'Clase zorrovideo de prueba', 'Prueba', '{}');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.buscar('zorroabierto') where tipo = 'clase') = 1, 'buscar: el Club encuentra una palabra de la transcripción de una clase abierta');
select pg_temp.ok((select fragmento from public.buscar('zorroabierto') where tipo = 'clase') like '%«zorroabierto»%', 'buscar: con su fragmento y la palabra marcada');
select pg_temp.ok(not exists (select 1 from public.buscar('zorrocompleto')), 'buscar: al Club NO le sale (ni su fragmento) una clase «solo completo»');
select pg_temp.ok(not exists (select 1 from public.buscar('zorrosemana')), 'buscar: al Club NO le sale una clase de un módulo aún cerrado');
select pg_temp.ok((select count(*) from public.buscar('zorrobiblioteca') where tipo = 'recurso') = 1, 'buscar: el Club encuentra los recursos de la Biblioteca');
select pg_temp.ok(not exists (select 1 from public.buscar('zorrovideo')), 'buscar: las clases en vídeo de la Biblioteca NO salen');
select pg_temp.ok(not exists (select 1 from public.buscar('Jarvis OS') where tipo = 'sistema'), 'buscar: al Club NO le salen los Sistemas');

select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.buscar('zorrocompleto') where tipo = 'clase') = 1, 'buscar: al completo sí le sale la clase «solo completo»');
select pg_temp.ok((select count(*) from public.buscar('Jarvis OS') where tipo = 'sistema') = 1, 'buscar: al completo le salen los Sistemas');

select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok(not exists (select 1 from public.buscar('zorroabierto')) and not exists (select 1 from public.buscar('zorrobiblioteca')), 'buscar: un alumno pausado no encuentra nada');
select pg_temp.yo_mismo();

select 'RLS contenido: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

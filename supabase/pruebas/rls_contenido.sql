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

select 'RLS contenido: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

-- Pruebas de la migración 202611030001: la comunidad real. Lee y escribe quien tiene la sección Comunidad (Club y completo
-- por defecto) y el equipo; el pausado no. El autor y su nombre los pone la base de datos; solo el equipo firma como
-- «Equipo Maestria», fija y publica Anuncios. Cada uno borra lo suyo; el equipo, todo.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

delete from public.ajustes where clave = 'secciones';
create temp table c_ids (clave text primary key, id uuid);
grant all on c_ids to authenticated;

-- 1) El Club publica: el autor es él, con su nombre, aunque intente firmar como equipo o fijar
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(public.tiene_extra('comunidad'), 'Club sin ajustes: sí comunidad');
insert into public.publicaciones (categoria, titulo, texto, como_equipo) values ('General', 'Hola, soy del Club', 'Me presento', true);
insert into c_ids select 'club', id from public.publicaciones where titulo = 'Hola, soy del Club';
select pg_temp.ok((select autor_nombre = 'Club Hoy' and not como_equipo and not fijada and autor_id = '00000000-0000-0000-0000-00000000000a'
  from public.publicaciones where id = (select id from c_ids where clave = 'club')), 'Club: firma con su nombre, no como equipo');
select pg_temp.falla($$insert into public.publicaciones (categoria, titulo) values ('Anuncios', 'Anuncio falso')$$, 'Club NO publica Anuncios');
select pg_temp.falla($$insert into public.publicaciones (titulo, autor_id) values ('Por otro', '00000000-0000-0000-0000-00000000000b')$$, 'Club NO elige el autor');
update public.publicaciones set fijada = true where id = (select id from c_ids where clave = 'club');
select pg_temp.ok((select not fijada from public.publicaciones where id = (select id from c_ids where clave = 'club')), 'Club NO fija');

-- 2) El completo lee, comenta y da «me gusta»; el comentario lleva su nombre
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.publicaciones where id = (select id from c_ids where clave = 'club')) = 1, 'completo lee la publicación del Club');
insert into public.comentarios (publicacion_id, texto, como_equipo) values ((select id from c_ids where clave = 'club'), '¡Bienvenido!', true);
select pg_temp.ok((select autor_nombre = 'Completo Hoy' and not como_equipo from public.comentarios where texto = '¡Bienvenido!'), 'completo: comenta con su nombre');
insert into public.me_gusta (publicacion_id, alumno_id) values ((select id from c_ids where clave = 'club'), '00000000-0000-0000-0000-00000000000b');
select pg_temp.falla($$insert into public.me_gusta (publicacion_id, alumno_id) values ((select id from c_ids where clave = 'club'), '00000000-0000-0000-0000-00000000000a')$$, 'completo NO da me gusta por otro');
delete from public.publicaciones where id = (select id from c_ids where clave = 'club');
select pg_temp.ok((select count(*) from public.publicaciones where id = (select id from c_ids where clave = 'club')) = 1, 'completo NO borra la publicación de otro');

-- 3) El pausado no entra
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select count(*) from public.publicaciones) = 0, 'pausado NO lee la comunidad');
select pg_temp.falla($$insert into public.publicaciones (titulo) values ('Pausado escribe')$$, 'pausado NO publica');

-- 4) El equipo firma como «Equipo Maestria», fija y publica Anuncios; borra lo de otros
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
insert into public.publicaciones (categoria, titulo, texto, como_equipo) values ('Anuncios', 'Bienvenida', 'Preséntate', true);
select pg_temp.ok((select autor_nombre = 'Equipo Maestria' and como_equipo and autor_foto is null from public.publicaciones where titulo = 'Bienvenida'), 'equipo: firma como Equipo Maestria');
update public.publicaciones set fijada = true where titulo = 'Bienvenida';
select pg_temp.ok((select fijada from public.publicaciones where titulo = 'Bienvenida'), 'equipo: fija');
select pg_temp.falla($$update public.publicaciones set titulo = 'Cambiado' where titulo = 'Bienvenida'$$, 'equipo NO cambia el título (solo fijar)');
insert into public.comentarios (publicacion_id, texto, como_equipo) values ((select id from public.publicaciones where titulo = 'Bienvenida'), 'Cuéntanos de dónde eres', true);
select pg_temp.ok((select autor_nombre = 'Equipo Maestria' from public.comentarios where texto = 'Cuéntanos de dónde eres'), 'equipo: comenta como Equipo Maestria');
delete from public.comentarios where texto = '¡Bienvenido!';
select pg_temp.ok((select count(*) from public.comentarios where texto = '¡Bienvenido!') = 0, 'equipo: borra el comentario de un alumno');

-- 4b) Puntos por comentar (Cristian, 3 nov): +5 (ajustes.puntos.comentario) una vez por publicación, como mucho 5 al día,
-- no en lo propio y no el equipo
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) = 1 and sum(puntos) = (select (valor ->> 'comentario')::int from public.ajustes where clave = 'puntos')
  from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'comentario'), 'comentar suma los puntos de comentario');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.comentarios (publicacion_id, texto) values ((select id from c_ids where clave = 'club'), 'Otra vez yo');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into public.comentarios (publicacion_id, texto) values ((select id from c_ids where clave = 'club'), 'Gracias a todos');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
insert into public.publicaciones (categoria, titulo) select 'General', 'Tope ' || n from generate_series(1, 6) n;
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into public.comentarios (publicacion_id, texto) select id, 'Comento' from public.publicaciones where titulo like 'Tope %';
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000b' and motivo = 'comentario') = 5,
  'como mucho 5 comentarios con puntos al día (y uno por publicación)');
select pg_temp.ok(not exists (select 1 from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000a' and motivo = 'comentario'), 'comentar en lo propio NO suma');
select pg_temp.ok(not exists (select 1 from public.puntos where alumno_id = '00000000-0000-0000-0000-00000000000d' and motivo = 'comentario'), 'el equipo NO suma por comentar');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.puntos_por_comentario()', 'execute'), 'nadie llama a mano a los puntos por comentar');

-- 5) Cada uno borra lo suyo; el anónimo no ve nada
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.publicaciones where titulo = 'Bienvenida' and fijada) = 1, 'Club ve la bienvenida fijada');
delete from public.publicaciones where id = (select id from c_ids where clave = 'club');
select pg_temp.ok((select count(*) from public.publicaciones where id = (select id from c_ids where clave = 'club')) = 0, 'Club borra la suya');
select pg_temp.yo_mismo();
set local role anon;
select pg_temp.falla($$select count(*) from public.publicaciones$$, 'anónimo NO lee la comunidad');
reset role;

-- 5b) Resumen de la cabecera: solo números; el pausado no lo ve
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select miembros >= 2 from public.resumen_comunidad()), 'completo: ve cuántos miembros hay');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select miembros = 0 from public.resumen_comunidad()), 'pausado: NO ve el resumen');
select pg_temp.yo_mismo();
-- Sin llamarla como anon: en la imagen local de Postgres, denegar una función a anon desde psql tumba el proceso (pasa
-- también con ranking(), que ya existía). Se mira el permiso, como en rls_secciones.
select pg_temp.ok(not has_function_privilege('anon', 'public.resumen_comunidad()', 'execute'), 'anónimo NO llama al resumen');

-- 6) Comunidad oculta en el menú: el alumno ya no entra; el equipo sí
insert into public.ajustes (clave, valor) values ('secciones', '{"comunidad": {"oculta": true}}');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not public.tiene_extra('comunidad'), 'Comunidad oculta: completo NO entra');
select pg_temp.ok((select count(*) from public.publicaciones) = 0, 'Comunidad oculta: completo NO lee');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.publicaciones where titulo = 'Bienvenida') = 1, 'Comunidad oculta: el equipo sí lee');
select pg_temp.yo_mismo();

select 'RLS comunidad: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

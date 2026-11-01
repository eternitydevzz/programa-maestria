-- Pruebas de la Fase 8 (C1): niveles, certificados, verificación pública y emisión a mano. Ojo: nunca se llama por SQL a
-- una función sin permiso de ejecución, ni como anon ni como authenticated (en la imagen local tumba Postgres; 31 oct).
-- La lógica del nivel es la de nivel_alumno() (B1) y revisar_nivel() (C1): se prueba aquí, contra la base de verdad.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

-- La tabla de niveles del plan (no depende de lo que el admin haya editado: se deshace con el rollback)
update public.ajustes set valor = '[{"nivel":"aprendiz","m":"Aprendiz","f":"Aprendiz","puntos":300},{"nivel":"explorador","m":"Explorador","f":"Exploradora","puntos":600},{"nivel":"mago","m":"Mago","f":"Maga","puntos":1000},{"nivel":"maestro","m":"Maestro","f":"Maestra","puntos":1800,"entregables_completo":5,"dias_club":60},{"nivel":"gran_maestro","m":"Gran Maestro","f":"Gran Maestra","puntos":2500,"entregables_completo":10,"dias_club":120}]'::jsonb
where clave = 'niveles';

-- Personas propias: una alumna del Club (Maga, 30 días), un completo, un Club con avisos apagados, una cuenta real y un admin
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000030', 'maga-rls@test.dev'),
  ('00000000-0000-0000-0000-000000000031', 'completo-niv@test.dev'),
  ('00000000-0000-0000-0000-000000000032', 'sin-avisos@test.dev'),
  ('00000000-0000-0000-0000-000000000033', 'real-niv@ejemplo.com'),
  ('00000000-0000-0000-0000-000000000034', 'admin-niv@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta, tratamiento, avisos_email) values
  ('00000000-0000-0000-0000-000000000030', 'Ana Maga',      'maga-rls@test.dev',     'alumno', 'membresia', 'activo', 'manual', true,  now() - interval '30 days', 'femenino', true),
  ('00000000-0000-0000-0000-000000000031', 'Luis Completo', 'completo-niv@test.dev', 'alumno', 'completo',  'activo', 'manual', true,  now(), 'masculino', true),
  ('00000000-0000-0000-0000-000000000032', 'Sin Avisos',    'sin-avisos@test.dev',   'alumno', 'membresia', 'activo', 'manual', true,  now(), null, false),
  ('00000000-0000-0000-0000-000000000033', 'Real Nivel',    'real-niv@ejemplo.com',  'alumno', 'membresia', 'activo', 'manual', false, now(), null, true),
  ('00000000-0000-0000-0000-000000000034', 'Admin Niv',     'admin-niv@test.dev',    'admin',  null,        'activo', 'manual', true,  now(), null, true);

create temp table cod (codigo text);
grant all on cod to authenticated, anon;

-- 299 → sin nivel; 300 → Aprendiz (los puntos los escribe el servidor; el trigger nuevo revisa el nivel) ------------
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-000000000030', 'ajuste_admin', gen_random_uuid(), 299);
select pg_temp.ok(not exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030'), '299 puntos: sin nivel ni certificado');
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-000000000030', 'ajuste_admin', gen_random_uuid(), 1);
select pg_temp.ok((select array_agg(nivel) from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030') = array['aprendiz'], '300 puntos: certificado de Aprendiz');
select pg_temp.ok((select count(*) from public.notificaciones where alumno_id = '00000000-0000-0000-0000-000000000030' and tipo = 'nivel' and enlace = '/perfil#certificados') = 1, 'al subir: una notificación');
select pg_temp.ok((select count(*) from public.emails_salida where clave_unica = '22:00000000-0000-0000-0000-000000000030:aprendiz' and tipo = 22) = 1, 'al subir: el email 22 en la cola');
select pg_temp.ok(not exists (select 1 from public.eventos_ghl where datos->>'email' = 'maga-rls@test.dev'), 'una cuenta de prueba NO manda el evento a GHL');

-- De 300 a 1.800 de golpe, con 30 días en el Club: Explorador y Mago (dos de golpe), pero NO Maestro --------------------
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-000000000030', 'ajuste_admin', gen_random_uuid(), 1500);
select pg_temp.ok((select count(*) from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030') = 3, 'sube dos niveles de golpe: dos certificados más');
select pg_temp.ok(not exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030' and nivel = 'maestro'), 'Club con 1.800 puntos y 30 días: NO es Maestra');
select pg_temp.ok(public.nivel_alumno('00000000-0000-0000-0000-000000000030') ->> 'nombre' = 'Maga', 'la alumna que eligió Maga ve «Maga»');
select pg_temp.ok((public.nivel_alumno('00000000-0000-0000-0000-000000000030') ->> 'faltan_dias')::int between 29 and 31, 'le faltan unos 30 días para Maestra');
select pg_temp.ok((select texto from public.notificaciones where alumno_id = '00000000-0000-0000-0000-000000000030' and texto like '%Maga%' limit 1) is not null, 'la notificación usa su forma (Maga)');

-- Repetir no duplica
select pg_temp.ok(public.revisar_nivel('00000000-0000-0000-0000-000000000030') = 0, 'revisar otra vez no crea nada');
select pg_temp.ok((select count(*) from public.emails_salida where para = 'maga-rls@test.dev' and tipo = 22) = 3, 'un email 22 por nivel, sin repetir');

-- Con 60 días: al cargar la plataforma (revisar_mi_nivel) pasa a Maestra sin sumar puntos ---------------------------
update public.perfiles set fecha_alta = now() - interval '61 days' where id = '00000000-0000-0000-0000-000000000030';
select pg_temp.como('00000000-0000-0000-0000-000000000030');
select pg_temp.ok(public.revisar_mi_nivel() = 1, 'Club con 1.800 puntos y 60 días: revisar_mi_nivel crea el de Maestra');
select pg_temp.ok((select count(*) from public.certificados) = 4, 'la alumna ve sus 4 certificados');
insert into cod select codigo from public.certificados where nivel = 'maestro';
-- Lo que NO puede hacer
select pg_temp.falla($$insert into public.certificados (alumno_id, nivel, plan) values ('00000000-0000-0000-0000-000000000030', 'gran_maestro', 'membresia')$$, 'el alumno NO puede crearse un certificado');
update public.certificados set nivel = 'gran_maestro', ruta_pdf = 'otro.pdf';
delete from public.certificados;
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030' and ruta_pdf is null and nivel <> 'gran_maestro') = 4, 'el alumno NO puede cambiar ni borrar sus certificados');
select pg_temp.como('00000000-0000-0000-0000-000000000030');
select pg_temp.falla($$select public.emitir_certificado('00000000-0000-0000-0000-000000000030', 'gran_maestro')$$, 'el alumno NO puede emitirse un certificado');
-- Sin permiso se comprueba con has_function_privilege: llamar por SQL a una función sin permiso tumba el Postgres local
select pg_temp.ok(not has_function_privilege('authenticated', 'public.revisar_nivel(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.revisar_niveles_todos()', 'execute')
  and not has_function_privilege('authenticated', 'public.crear_certificado(uuid, text, text)', 'execute'), 'el alumno NO puede llamar a revisar_nivel(), revisar_niveles_todos() ni crear_certificado()');
select public.marcar_celebrado();
select pg_temp.ok((select bool_and(celebrado) from public.certificados), 'marca sus celebraciones como vistas');

-- Otro alumno: no ve los certificados de ella ni le marca nada
select pg_temp.como('00000000-0000-0000-0000-000000000031');
select pg_temp.ok((select count(*) from public.certificados) = 0, 'un alumno NO ve los certificados de otro');
select pg_temp.ok(jsonb_array_length(public.tabla_niveles()) = 5 and public.tabla_niveles() -> 3 ->> 'dias_club' = '60', 'el alumno lee la tabla de niveles con sus requisitos');
select pg_temp.yo_mismo();
update public.certificados set celebrado = false where alumno_id = '00000000-0000-0000-0000-000000000030';
select pg_temp.como('00000000-0000-0000-0000-000000000031');
select public.marcar_celebrado();
select pg_temp.yo_mismo();
select pg_temp.ok((select count(*) from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030' and not celebrado) = 4, 'marcar_celebrado NO toca los de otro');

-- Completo: 1.800 puntos y 3 entregables aprobados → NO Maestro; con 5 → sí ------------------------------------------
create temp table cl as select id, row_number() over (order by id) as n from public.clases limit 5;
insert into public.entregables (alumno_id, clase_id, texto, estado)
select '00000000-0000-0000-0000-000000000031', id, 'ok', 'aprobado' from cl where n <= 3;
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-000000000031', 'ajuste_admin', gen_random_uuid(), 1800);
select pg_temp.ok(not exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000031' and nivel = 'maestro')
  and exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000031' and nivel = 'mago'), 'completo con 1.800 puntos y 3 aprobados: Mago, NO Maestro');
insert into public.entregables (alumno_id, clase_id, texto, estado)
select '00000000-0000-0000-0000-000000000031', id, 'ok', 'aprobado' from cl where n > 3;
select pg_temp.ok(exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000031' and nivel = 'maestro'), 'con 5 aprobados (y sus puntos): Maestro');
select pg_temp.ok((select texto from public.notificaciones where alumno_id = '00000000-0000-0000-0000-000000000031' and texto like '%Maestro%' limit 1) is not null, 'en masculino: «Maestro»');

-- Avisos apagados: certificado y notificación, pero sin email 22. Cuenta real: evento de GHL --------------------------
insert into public.puntos (alumno_id, motivo, referencia, puntos) values
  ('00000000-0000-0000-0000-000000000032', 'ajuste_admin', gen_random_uuid(), 300),
  ('00000000-0000-0000-0000-000000000033', 'ajuste_admin', gen_random_uuid(), 300);
select pg_temp.ok(exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000032')
  and not exists (select 1 from public.emails_salida where para = 'sin-avisos@test.dev' and tipo = 22), 'con los avisos apagados NO se encola el email 22');
select pg_temp.ok((select count(*) from public.eventos_ghl where tipo = 'nivel_nuevo' and datos->>'email' = 'real-niv@ejemplo.com') = 1, 'una cuenta real manda «nivel_nuevo» a la cola de GHL');

-- Al equipo no se le crean certificados aunque tenga puntos
insert into public.puntos (alumno_id, motivo, referencia, puntos) values ('00000000-0000-0000-0000-000000000034', 'ajuste_admin', gen_random_uuid(), 3000);
select pg_temp.ok(not exists (select 1 from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000034'), 'el equipo NO recibe certificados');

-- El admin emite a mano y lee todos ------------------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-000000000034');
select pg_temp.ok(public.emitir_certificado('00000000-0000-0000-0000-000000000032', 'mago'), 'el admin emite un certificado a mano');
select pg_temp.ok(not public.emitir_certificado('00000000-0000-0000-0000-000000000032', 'mago'), 'emitir el mismo otra vez no lo duplica');
select pg_temp.falla($$select public.emitir_certificado('00000000-0000-0000-0000-000000000032', 'dragon')$$, 'un nivel inventado se rechaza');
select pg_temp.ok((select emitido_por from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000032' and nivel = 'mago') = 'admin', 'queda como emitido por el admin');
select pg_temp.ok((select count(*) from public.certificados where alumno_id = '00000000-0000-0000-0000-000000000030') = 4, 'el admin lee los certificados de los alumnos');

-- El editor no los ve
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.certificados) = 0, 'el editor NO ve certificados');

-- Verificación pública: con el código, nombre + nivel en su forma + fecha; un código inventado, nada. No se llama como
-- anon por SQL (en la imagen local puede tumbar Postgres, ver rls_contenido.sql): se comprueba el permiso y se llama
-- como otro alumno, que tampoco puede leer la tabla. La llamada de verdad sin sesión se prueba en la página (tramo 2).
select pg_temp.yo_mismo();
select pg_temp.ok(has_function_privilege('anon', 'public.verificar_certificado(text)', 'execute'), 'sin sesión se puede verificar un código (permiso)');
select pg_temp.ok(not has_function_privilege('anon', 'public.revisar_mi_nivel()', 'execute') and not has_function_privilege('anon', 'public.emitir_certificado(uuid, text)', 'execute')
  and not has_function_privilege('anon', 'public.marcar_celebrado()', 'execute') and not has_function_privilege('anon', 'public.tabla_niveles()', 'execute'), 'sin sesión NO se revisa, emite, marca ni lee la tabla (permiso)');
select pg_temp.como('00000000-0000-0000-0000-000000000031');
select pg_temp.ok((select nivel_nombre from public.verificar_certificado((select lower(codigo) from cod))) = 'Maestra', 'verifica un código (también en minúsculas): Maestra');
select pg_temp.ok((select nombre from public.verificar_certificado((select codigo from cod))) = 'Ana Maga', 'la verificación dice el nombre');
select pg_temp.ok((select count(*) from public.verificar_certificado('NOEXISTE00')) = 0, 'un código inventado no devuelve nada');
select pg_temp.yo_mismo();
set local role anon;
select pg_temp.ok((select count(*) from public.certificados) = 0, 'sin sesión NO se lee la tabla de certificados');
reset role;

-- C2: «Nueva clase» de Inicio (publicada_en y mis_clases_nuevas) ---------------------------------------------------
update public.clases set estado = 'borrador', publicada_en = now() - interval '30 days' where id in ((select m01_01 from ids), (select m01_08 from ids));
select pg_temp.ok((select count(*) from public.clases where id = (select m01_01 from ids) and publicada_en < now() - interval '29 days') = 1, 'pasar a borrador no cambia publicada_en');
update public.clases set estado = 'publicada' where id in ((select m01_01 from ids), (select m01_08 from ids));
select pg_temp.ok((select count(*) from public.clases where id in ((select m01_01 from ids), (select m01_08 from ids)) and publicada_en > now() - interval '1 minute') = 2, 'al publicar se apunta publicada_en');
update public.clases set titulo = titulo where id = (select m01_01 from ids);
select pg_temp.ok((select publicada_en > now() - interval '1 minute' from public.clases where id = (select m01_01 from ids)), 'editar otra cosa no la mueve');
-- 202611010006: una clase publicada ANTES de clases_nuevas_desde (lo subido el día del lanzamiento) en un módulo del día del alta no es nueva
update public.ajustes set valor = '"2999-01-01T00:00:00Z"' where clave = 'clases_nuevas_desde';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.mis_clases_nuevas() where codigo = 'M01'), 'lo publicado antes del corte en un módulo del día 1 NO sale como nuevo');
select pg_temp.yo_mismo();
-- Un módulo semanal que se le abrió hace 3 días (alta hace 10, M02 en la semana 2) sí sale; con alta hace 20 días, ya no
update public.modulos set drip_completo_semana = 2 where codigo = 'M02';
update public.perfiles set fecha_alta = now() - interval '10 days' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select codigo from public.mis_clases_nuevas() limit 1) = 'M02', 'el módulo que se le abrió esta semana sale como nuevo (el primero)');
select pg_temp.yo_mismo();
update public.perfiles set fecha_alta = now() - interval '20 days' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(not exists (select 1 from public.mis_clases_nuevas() where codigo = 'M02'), 'pasada su semana, el módulo ya NO es nuevo');
select pg_temp.yo_mismo();
update public.perfiles set fecha_alta = now() where id = '00000000-0000-0000-0000-00000000000b';
-- Publicada después del corte: nueva 7 días aunque el módulo se abriera el día del alta
update public.ajustes set valor = to_jsonb(now() - interval '1 day') where clave = 'clases_nuevas_desde';
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(exists (select 1 from public.mis_clases_nuevas() where codigo = 'M01' and num = '08'), 'el completo ve la clase nueva solo completo (M01-08)');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok(exists (select 1 from public.mis_clases_nuevas() where codigo = 'M01' and num = '01')
  and not exists (select 1 from public.mis_clases_nuevas() where codigo = 'M01' and num = '08'), 'el Club ve M01-01 nueva pero NO la solo completo');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select count(*) from public.mis_clases_nuevas()) = 0, 'el pausado no ve clases nuevas');
select pg_temp.yo_mismo();
select pg_temp.ok(not has_function_privilege('anon', 'public.mis_clases_nuevas()', 'execute'), 'sin sesión NO se piden las clases nuevas (permiso)');

select 'RLS niveles: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

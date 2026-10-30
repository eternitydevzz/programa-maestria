-- Pruebas de RLS de las Fases 1 y 2 (plan técnico §12): planes, drip, pausado, vencido, editor, sin sesión y el hook del JWT.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

select pg_temp.ok((select solo_completo from public.clases where id = (select m01_08 from ids)), 'semilla: M01-08 es solo completo');

-- Club, semana 1 ------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) from public.modulos) = 22, 'club ve los 21 módulos + B01 (todos en su plan)');
select pg_temp.ok(exists (select 1 from public.clases_contenido where clase_id = (select m01_01 from ids)), 'club lee el contenido de M01-01');
select pg_temp.ok(not exists (select 1 from public.clases_contenido where clase_id = (select m01_08 from ids)), 'club NO lee el contenido de un episodio solo completo');
select pg_temp.ok(not exists (select 1 from public.clases_contenido where clase_id = (select m02_01 from ids)), 'club en semana 1 NO lee M02 (se abre en la semana 2)');
select pg_temp.ok(public.motivo_candado((select m01_08 from ids)) ->> 'motivo' = 'plan', 'candado de plan en M01-08 para el club');
select pg_temp.ok(public.motivo_candado((select m02_01 from ids)) ->> 'motivo' = 'tiempo', 'candado de tiempo en M02-01 en la semana 1');
select pg_temp.ok(public.motivo_candado((select m01_01 from ids)) is null, 'sin candado en M01-01');
select pg_temp.ok((select count(*) from public.perfiles) = 1, 'club solo lee su propio perfil');
select pg_temp.ok((select count(*) from public.sistemas) = 0, 'club NO lee la tabla de sistemas (guías y repos)');
select pg_temp.ok((select count(*) from public.sistemas_tarjetas()) = 7, 'club ve las 7 tarjetas de sistemas por la función');
insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids));
select pg_temp.ok((select count(*) from public.progreso) = 1, 'club marca M01-01 como hecha');

do $$ begin
  insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000a', (select m01_08 from ids));
  raise exception 'FALLA: club pudo marcar un episodio solo completo';
exception when insufficient_privilege or check_violation then null; when others then
  if sqlerrm like 'FALLA:%' then raise; end if;
end $$;
select pg_temp.ok(true, 'club NO puede marcar un episodio que no ve');

do $$ begin
  insert into public.progreso (alumno_id, clase_id) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids));
  raise exception 'FALLA: club pudo escribir progreso de otro alumno';
exception when insufficient_privilege or check_violation then null; when others then
  if sqlerrm like 'FALLA:%' then raise; end if;
end $$;
select pg_temp.ok(true, 'club NO puede escribir progreso de otro');

do $$ begin
  update public.perfiles set plan = 'completo' where id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'FALLA: el alumno pudo cambiarse el plan';
exception when insufficient_privilege then null; when others then
  if sqlerrm like 'FALLA:%' then raise; end if;
end $$;
select pg_temp.ok(true, 'el alumno NO puede cambiarse el plan');
update public.perfiles set nombre = 'Club Renombrado' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select nombre from public.perfiles) = 'Club Renombrado', 'el alumno SÍ puede cambiar su nombre');
select pg_temp.ok((select count(*) from public.solicitudes) = 0 and (select count(*) from public.limites) = 0, 'el alumno no lee solicitudes ni límites');
select pg_temp.ok(not exists (select 1 from public.archivos where clase_id in ((select m01_08 from ids), (select m02_01 from ids))), 'club NO lee archivos de un episodio solo completo ni de un módulo cerrado');
select pg_temp.ok(not exists (select 1 from public.skills where clase_id = (select m01_08 from ids)), 'club NO lee las skills de un episodio solo completo');
select pg_temp.ok(not exists (select 1 from storage.objects), 'el alumno NO lista ningún archivo de Storage (los da el servidor con URL firmada)');
insert into public.notas (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids), 'nota del club');
insert into public.pasos_hechos (alumno_id, clase_id, indice) values ('00000000-0000-0000-0000-00000000000a', (select m01_01 from ids), 0);
select pg_temp.ok((select count(*) from public.notas) = 1 and (select count(*) from public.pasos_hechos) = 1, 'club guarda su nota y su paso en M01-01');
do $$ begin
  insert into public.notas (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000a', (select m01_08 from ids), 'x');
  raise exception 'FALLA: club pudo escribir una nota en un episodio que no ve';
exception when insufficient_privilege or check_violation then null; when others then
  if sqlerrm like 'FALLA:%' then raise; end if;
end $$;
select pg_temp.ok(true, 'club NO puede escribir notas en un episodio que no ve');
do $$ begin
  insert into public.notas (alumno_id, clase_id, texto) values ('00000000-0000-0000-0000-00000000000b', (select m01_01 from ids), 'x');
  raise exception 'FALLA: club pudo escribir la nota de otro alumno';
exception when insufficient_privilege or check_violation then null; when others then
  if sqlerrm like 'FALLA:%' then raise; end if;
end $$;
select pg_temp.ok(true, 'club NO puede escribir la nota de otro');

-- Club, semana 2 (alta hace 8 días) --------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000e');
select pg_temp.ok(exists (select 1 from public.clases_contenido where clase_id = (select m02_01 from ids)), 'club en semana 2 SÍ lee M02-01');
select pg_temp.ok((select count(*) from public.progreso) = 0, 'otro alumno NO ve el progreso del primero');
select pg_temp.ok((select count(*) from public.notas) = 0 and (select count(*) from public.pasos_hechos) = 0, 'otro alumno NO ve las notas ni los pasos del primero');
select pg_temp.ok(exists (select 1 from public.archivos where clase_id = (select m02_01 from ids)), 'club en semana 2 SÍ lee los archivos de M02-01');

-- Completo ---------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok(exists (select 1 from public.clases_contenido where clase_id = (select m01_08 from ids)), 'completo SÍ lee un episodio solo completo');
select pg_temp.ok((select count(*) from public.sistemas) = 7, 'completo lee la tabla de sistemas');
select pg_temp.ok(exists (select 1 from public.archivos where clase_id = (select m01_08 from ids)) and exists (select 1 from public.skills where clase_id = (select m01_08 from ids)), 'completo SÍ lee archivos y skills de un episodio solo completo');

-- Pausado y vencido ---------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.ok((select count(*) from public.modulos) = 0, 'pausado no ve módulos');
select pg_temp.ok(not exists (select 1 from public.clases_contenido), 'pausado no lee ningún contenido');
select pg_temp.como('00000000-0000-0000-0000-00000000000f');
select pg_temp.ok(not exists (select 1 from public.clases_contenido), 'completo vencido (acceso_hasta pasado) no lee contenido');

-- Editor -----------------------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.ok((select count(*) from public.perfiles) = 1, 'el editor NO lee los perfiles (emails) de los alumnos');
select pg_temp.ok((select count(*) from public.clases_contenido) = (select contenido_total from ids), 'el editor lee todo el contenido');

-- Sin sesión -----------------------------------------------------------------------------
select pg_temp.yo_mismo();
set local role anon;
select pg_temp.ok((select count(*) from public.modulos) = 0 and (select count(*) from public.clases) = 0 and (select count(*) from public.perfiles) = 0, 'sin sesión no se lee nada');

-- Hook del JWT ----------------------------------------------------------------------------
reset role;
select pg_temp.ok(public.custom_access_token_hook(jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000d', 'claims', '{}'::jsonb)) #>> '{claims,user_role}' = 'editor', 'el hook mete el rol en el JWT');

select 'RLS base (fases 1 y 2): ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

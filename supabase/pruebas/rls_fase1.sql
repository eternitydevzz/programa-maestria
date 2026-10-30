-- Pruebas de RLS de las Fases 1, 2 y 3 (plan técnico §12). Todo dentro de una transacción que se deshace al final.
-- Uso: psql "$DB" -v ON_ERROR_STOP=1 -f supabase/pruebas/rls_fase1.sql
-- Cada comprobación que falla lanza un error con su nombre; si termina con «RLS fase 1: N comprobaciones OK», todo pasó.
begin;

create temp table resultados (n serial, prueba text);
grant all on resultados to authenticated, anon;
grant usage, select on sequence resultados_n_seq to authenticated, anon;

create or replace function pg_temp.ok(cond boolean, nombre text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FALLA: %', nombre; end if;
  insert into resultados (prueba) values (nombre);
end $$;

create or replace function pg_temp.como(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.yo_mismo() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Personas de prueba ----------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'club@test.dev'),
  ('00000000-0000-0000-0000-00000000000b', 'completo@test.dev'),
  ('00000000-0000-0000-0000-00000000000c', 'pausado@test.dev'),
  ('00000000-0000-0000-0000-00000000000d', 'editor@test.dev'),
  ('00000000-0000-0000-0000-00000000000e', 'club-semana2@test.dev'),
  ('00000000-0000-0000-0000-00000000000f', 'vencido@test.dev');
insert into public.perfiles (id, nombre, email, rol, plan, estado, origen, es_prueba, fecha_alta, acceso_hasta) values
  ('00000000-0000-0000-0000-00000000000a', 'Club Hoy',      'club@test.dev',          'alumno', 'membresia', 'activo',  'manual', true, now(), null),
  ('00000000-0000-0000-0000-00000000000b', 'Completo Hoy',  'completo@test.dev',      'alumno', 'completo',  'activo',  'manual', true, now(), now() + interval '6 months'),
  ('00000000-0000-0000-0000-00000000000c', 'Pausado',       'pausado@test.dev',       'alumno', 'completo',  'pausado', 'manual', true, now(), null),
  ('00000000-0000-0000-0000-00000000000d', 'Editor',        'editor@test.dev',        'editor', null,        'activo',  'manual', true, now(), null),
  ('00000000-0000-0000-0000-00000000000e', 'Club Semana 2', 'club-semana2@test.dev',  'alumno', 'membresia', 'activo',  'manual', true, now() - interval '8 days', null),
  ('00000000-0000-0000-0000-00000000000f', 'Vencido',       'vencido@test.dev',       'alumno', 'completo',  'activo',  'manual', true, now() - interval '200 days', now() - interval '1 day');

-- Contenido protegido de prueba: M01-01 (abierta para todos) y M01-08 (solo completo); M02-01 (semana 2)
insert into public.clases_contenido (clase_id, resumen)
select c.id, 'Resumen de prueba ' || m.codigo || '-' || c.num
from public.clases c join public.modulos m on m.id = c.modulo_id
where (m.codigo = 'M01' and c.num in ('01','08')) or (m.codigo = 'M02' and c.num = '01');

create temp table ids as
select (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo='M01' and c.num='01') as m01_01,
       (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo='M01' and c.num='08') as m01_08,
       (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo='M02' and c.num='01') as m02_01,
       (select count(*) from public.clases_contenido) as contenido_total; -- contado sin RLS (puede haber contenido real)
grant select on ids to authenticated, anon;

-- Fase 2: archivos y skills en un episodio solo completo (M01-08) y en uno de la semana 2 (M02-01)
insert into public.archivos (clase_id, nombre, ruta, tipo, tamano)
select id, 'prueba.pdf', 'prueba/' || id || '.pdf', 'pdf', 100 from public.clases where id in ((select m01_08 from ids), (select m02_01 from ids));
insert into public.skills (clase_id, nombre, formato, orden) values ((select m01_08 from ids), 'Skill de prueba', 'texto', 1);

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

-- Fase 3: ordenar módulos y guardar la estructura (panel de contenido) ------------------
create or replace function pg_temp.falla(sentencia text, nombre text) returns void language plpgsql as $$
begin
  begin
    execute sentencia;
  exception when others then
    insert into resultados (prueba) values (nombre);
    return;
  end;
  raise exception 'FALLA (debía dar error): %', nombre;
end $$;
-- Estructura actual de un módulo, sin una clase (p_sin) o con una clase añadida al final del primer grupo (p_mas)
create or replace function pg_temp.estructura(p_mod uuid, p_sin uuid default null, p_mas uuid default null) returns jsonb language sql as $$
  select jsonb_build_object('modulo', p_mod, 'grupos', coalesce(jsonb_agg(jsonb_build_object('grupo', g.id, 'clases',
    coalesce((select jsonb_agg(c.id order by c.orden) from public.clases c where c.grupo_id = g.id and c.id is distinct from p_sin), '[]'::jsonb)
    || case when p_mas is not null and g.orden = (select min(orden) from public.grupos where modulo_id = p_mod) then jsonb_build_array(p_mas) else '[]'::jsonb end)
    order by g.orden), '[]'::jsonb))
  from public.grupos g where g.modulo_id = p_mod $$;
-- ¿Los números del módulo van 01, 02… seguidos en el orden de grupos y clases?
create or replace function pg_temp.numeros_seguidos(p_mod uuid) returns boolean language sql as $$
  select coalesce(bool_and(num = lpad(n::text, 2, '0')), true)
  from (select c.num, row_number() over (order by g.orden, c.orden) n from public.clases c join public.grupos g on g.id = c.grupo_id where c.modulo_id = p_mod) x $$;

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select public.ordenar_modulos(array(select id from public.modulos order by orden))$$, 'un alumno NO puede ordenar módulos');
select pg_temp.falla($$select public.guardar_estructura('[]'::jsonb)$$, 'un alumno NO puede guardar la estructura');

select pg_temp.como('00000000-0000-0000-0000-00000000000d');
-- M01 al final y el resto en su orden (no depende de cómo esté ordenada la base al empezar)
select public.ordenar_modulos(array(select id from public.modulos where slug <> 'm01' order by orden) || (select id from public.modulos where slug = 'm01'));
select pg_temp.ok((select orden from public.modulos where slug = 'm01') = (select count(*) from public.modulos) and (select min(orden) from public.modulos) = 1, 'el editor ordena los módulos (M01 pasa al final)');
select pg_temp.ok((select bool_and(drip_membresia_semana = semana and drip_completo_semana = semana)
                     from (select drip_membresia_semana, drip_completo_semana, case when n <= 6 then 1 else n - 5 end semana
                             from (select *, row_number() over (order by orden) n from public.modulos where not es_bonus) y) x),
                  'el drip sigue al orden: los 6 primeros en la semana 1 y luego uno por semana, en los dos planes');
select pg_temp.ok((select drip_membresia_semana from public.modulos where slug = 'm01') = (select count(*) from public.modulos where not es_bonus) - 5, 'M01, ahora el último, se abre en la última semana');
select pg_temp.ok((select bool_and(drip_membresia_semana = 1) from public.modulos where es_bonus), 'el bonus no cuenta en el drip (sigue en la semana 1 del seed)');
select pg_temp.falla($$select public.ordenar_modulos(array(select id from public.modulos limit 3))$$, 'ordenar con la lista incompleta da error');
select pg_temp.falla($$select public.guardar_estructura(jsonb_build_array(jsonb_build_object('modulo', (select id from public.modulos where slug = 'm01'), 'grupos', jsonb_build_array(jsonb_build_object('grupo', (select id from public.grupos where modulo_id = (select id from public.modulos where slug = 'm02') limit 1), 'clases', '[]'::jsonb)))))$$, 'un grupo de otro módulo da error');

select pg_temp.yo_mismo();
create temp table mov as select (select id from public.modulos where slug = 'm01') m01, (select id from public.modulos where slug = 'm02') m02,
  (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.slug = 'm01' and c.num = '01') clase;
grant select on mov to authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select public.guardar_estructura(jsonb_build_array(pg_temp.estructura((select m02 from mov), null, (select clase from mov))));
select pg_temp.ok((select modulo_id from public.clases where id = (select clase from mov)) = (select m02 from mov), 'mover una clase a otro módulo la cambia de módulo');
select pg_temp.ok(pg_temp.numeros_seguidos((select m02 from mov)) and pg_temp.numeros_seguidos((select m01 from mov)), 'tras moverla, los dos módulos quedan numerados 01, 02… sin huecos (también el de origen)');
select pg_temp.ok((select num from public.clases where id = (select clase from mov)) = lpad((select count(*) from public.clases c where c.grupo_id = (select id from public.grupos where modulo_id = (select m02 from mov) order by orden limit 1))::text, 2, '0'), 'la clase movida queda la última de su grupo de destino (y los grupos de después se renumeran detrás)');

-- Sin sesión: se comprueba el permiso, no se llama como anon (en la imagen local de Supabase, llamar como anon a una
-- función sin permiso tumba Postgres con un segfault, también con contar_intento de la Fase 1; por la API da 404).
select pg_temp.yo_mismo();
select pg_temp.ok(not has_function_privilege('anon', 'public.guardar_estructura(jsonb)', 'execute') and not has_function_privilege('anon', 'public.ordenar_modulos(uuid[])', 'execute'), 'sin sesión NO se puede ordenar ni guardar la estructura (sin permiso de ejecución)');
set local role anon;
select pg_temp.ok((select count(*) from public.modulos) = 0 and (select count(*) from public.clases) = 0 and (select count(*) from public.perfiles) = 0, 'sin sesión no se lee nada');

-- Hook del JWT ----------------------------------------------------------------------------
reset role;
select pg_temp.ok(public.custom_access_token_hook(jsonb_build_object('user_id', '00000000-0000-0000-0000-00000000000d', 'claims', '{}'::jsonb)) #>> '{claims,user_role}' = 'editor', 'el hook mete el rol en el JWT');

select 'RLS fases 1 a 3: ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

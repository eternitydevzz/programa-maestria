-- Lo común a todas las pruebas de RLS (plan técnico §2.1 y §12): se carga al principio de cada rls_*.sql con \ir.
-- Abre la transacción; cada rls_*.sql termina con rollback, así que nada se queda en la base.
-- Uso: npm run test:rls (ejecuta todos los rls_*.sql).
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

-- La sentencia tiene que dar error (permiso o validación)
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

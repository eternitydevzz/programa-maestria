-- Pruebas de RLS del panel de contenido (Fase 3, entregas 1 y 2): ordenar módulos, guardar la estructura y el drip.
-- Si una comprobación falla lanza un error con su nombre; si termina con «… comprobaciones OK», todo pasó.
\ir _comun.sql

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
-- Migración 202611090001: el código sigue a la posición (M01, M02…), sin contar el bonus
select pg_temp.ok((select bool_and(codigo = 'M' || lpad(n::text, 2, '0')) from (select codigo, row_number() over (order by orden) n from public.modulos where not es_bonus) x),
                  'al ordenar, cada módulo toma el código de su posición (M01, M02…)');
select pg_temp.ok((select codigo from public.modulos where slug = 'm01') = 'M' || lpad((select count(*) from public.modulos where not es_bonus)::text, 2, '0'), 'M01 al final pasa a tener el último código');
select pg_temp.ok((select bool_and(codigo = 'B01') from public.modulos where es_bonus), 'el bonus se queda B01');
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

select pg_temp.ok(not has_function_privilege('authenticated', 'public.renumerar_codigos_modulos()', 'execute') and not has_function_privilege('anon', 'public.renumerar_codigos_modulos_como_equipo()', 'execute'),
                  'nadie llama directamente a renumerar los códigos (solo ordenar_modulos y el trigger de borrar)');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.falla($$select public.renumerar_codigos_modulos_como_equipo()$$, 'un alumno NO puede renumerar los códigos');
select pg_temp.yo_mismo();
delete from public.modulos where slug = 'm02';
select pg_temp.ok((select bool_and(codigo = 'M' || lpad(n::text, 2, '0')) from (select codigo, row_number() over (order by orden) n from public.modulos where not es_bonus) x),
                  'al borrar un módulo, los de detrás suben un número sin huecos');

select 'RLS panel (fase 3): ' || count(*) || ' comprobaciones OK' from resultados;
rollback;

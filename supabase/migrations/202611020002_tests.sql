-- «Subir de nivel» con tests (Cristian, 2 nov): un test por módulo y uno por nivel, de 10 preguntas con 4 respuestas.
-- Se aprueba con el 80 %. Aprobar un test de módulo suma ajustes.puntos.test una sola vez; aprobar el test de un nivel
-- suma justo los puntos que faltan para ese nivel (sube al instante; Maestro y Gran Maestro siguen pidiendo sus
-- entregables o días). Las preguntas las escribe el equipo (a mano, sin IA). Las respuestas correctas no salen nunca
-- de la base de datos: el alumno no lee la tabla; recibe las preguntas sin la correcta y corrige corregir_test().

alter type public.motivo_puntos add value if not exists 'test';
alter type public.motivo_puntos add value if not exists 'test_nivel';

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid unique references public.modulos(id) on delete cascade,
  nivel text unique check (nivel in ('aprendiz','explorador','mago','maestro','gran_maestro')),   -- el nivel al que sube
  titulo text not null check (char_length(titulo) between 2 and 120),
  -- [{ "p": "pregunta", "o": ["a","b","c","d"], "c": 0 }] (c = índice de la correcta)
  preguntas jsonb not null default '[]' check (jsonb_typeof(preguntas) = 'array'),
  estado public.estado_publica not null default 'borrador',
  actualizado_en timestamptz not null default now(),
  check ((modulo_id is null) <> (nivel is null))   -- o de un módulo o de un nivel
);
create trigger tests_actualizado before update on public.tests for each row execute function public.poner_actualizado_en();
alter table public.tests enable row level security;
create policy "editor y admin" on public.tests for all
  using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
revoke all on public.tests from anon;

create table public.intentos_test (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  aciertos int not null,
  total int not null,
  aprobado boolean not null,
  puntos int not null default 0,
  fecha timestamptz not null default now()
);
create index on public.intentos_test (alumno_id, test_id);
alter table public.intentos_test enable row level security;
create policy "mis intentos" on public.intentos_test for select
  using (alumno_id = (select auth.uid()) or public.mi_rol() in ('editor','admin'));
revoke all on public.intentos_test from anon;
revoke insert, update, delete on public.intentos_test from authenticated;   -- solo corregir_test() escribe

update public.ajustes set valor = valor || '{"test": 50}'::jsonb where clave = 'puntos' and not (valor ? 'test');

-- ¿Puede hacer este test? Publicado, con 1+ preguntas, con acceso; el de módulo si el módulo le está abierto; el de
-- nivel si es justo su siguiente nivel. El equipo (editor y admin) puede probarlos todos, también en borrador.
create function public.test_disponible(p_test uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare t public.tests; v_uid uuid := (select auth.uid()); v_equipo boolean;
begin
  if v_uid is null then return false; end if;
  select * into t from public.tests where id = p_test;
  if not found or jsonb_array_length(t.preguntas) = 0 then return false; end if;
  v_equipo := public.mi_rol() in ('editor','admin');
  if v_equipo then return true; end if;
  if t.estado <> 'publicada' or not public.tiene_acceso(v_uid) then return false; end if;
  if t.modulo_id is not null then return public.modulo_abierto(v_uid, t.modulo_id); end if;
  return t.nivel = public.nivel_alumno(v_uid) ->> 'siguiente_nivel';
end $$;
revoke execute on function public.test_disponible(uuid) from public, anon, authenticated;

-- Los tests que tiene a mano (popup «Subir de nivel»), sin preguntas
create function public.mis_tests() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'titulo', t.titulo, 'tipo', case when t.nivel is null then 'modulo' else 'nivel' end,
      'modulo', m.codigo, 'nivel', t.nivel, 'preguntas', jsonb_array_length(t.preguntas), 'borrador', t.estado <> 'publicada',
      'aprobado', exists (select 1 from public.intentos_test i where i.test_id = t.id and i.alumno_id = (select auth.uid()) and i.aprobado),
      'puntos', case when t.nivel is null then coalesce((select (valor ->> 'test')::int from public.ajustes where clave = 'puntos'), 0)
                     else (public.nivel_alumno((select auth.uid())) ->> 'faltan_puntos')::int end
    ) order by t.nivel is null, m.orden), '[]'::jsonb)
  from public.tests t left join public.modulos m on m.id = t.modulo_id
  where public.test_disponible(t.id)
$$;
revoke execute on function public.mis_tests() from public, anon;
grant execute on function public.mis_tests() to authenticated;

-- Las preguntas para hacerlo, sin la respuesta correcta
create function public.test_para_hacer(p_test uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'titulo', t.titulo,
           'preguntas', (select jsonb_agg(jsonb_build_object('p', q -> 'p', 'o', q -> 'o') order by i) from jsonb_array_elements(t.preguntas) with ordinality x(q, i)))
  from public.tests t where t.id = p_test and public.test_disponible(p_test)
$$;
revoke execute on function public.test_para_hacer(uuid) from public, anon;
grant execute on function public.test_para_hacer(uuid) to authenticated;

-- Corrige, guarda el intento y, si aprueba por primera vez, suma los puntos (el trigger de puntos revisa el nivel).
-- Devuelve la nota y qué preguntas falló (no cuál era la correcta). Como mucho 10 intentos por test y día.
create function public.corregir_test(p_test uuid, p_respuestas int[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.tests; v_uid uuid := (select auth.uid()); v_total int; v_aciertos int := 0; v_falladas int[] := '{}';
        v_aprobado boolean; v_ya boolean; v_puntos int := 0; i int;
begin
  if v_uid is null or not public.test_disponible(p_test) then raise exception 'no_disponible' using errcode = '42501'; end if;
  if (select count(*) from public.intentos_test where test_id = p_test and alumno_id = v_uid and fecha > now() - interval '1 day') >= 10 then
    raise exception 'demasiados_intentos' using errcode = '22023';
  end if;
  select * into t from public.tests where id = p_test;
  v_total := jsonb_array_length(t.preguntas);
  if coalesce(array_length(p_respuestas, 1), 0) <> v_total then raise exception 'respuestas' using errcode = '22023'; end if;
  for i in 1..v_total loop
    if p_respuestas[i] = (t.preguntas -> (i - 1) ->> 'c')::int then v_aciertos := v_aciertos + 1;
    else v_falladas := v_falladas || i; end if;
  end loop;
  v_aprobado := v_aciertos * 100 >= v_total * 80;
  v_ya := exists (select 1 from public.intentos_test where test_id = p_test and alumno_id = v_uid and aprobado);
  -- Solo los alumnos suman puntos (el equipo prueba sin sumar)
  if v_aprobado and not v_ya and exists (select 1 from public.perfiles where id = v_uid and rol = 'alumno') then
    if t.modulo_id is not null then
      v_puntos := coalesce((select (valor ->> 'test')::int from public.ajustes where clave = 'puntos'), 0);
      insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_uid, 'test', p_test, v_puntos)
        on conflict (alumno_id, motivo, referencia) do nothing;
    else
      v_puntos := greatest((public.nivel_alumno(v_uid) ->> 'faltan_puntos')::int, 0);
      if v_puntos > 0 then
        insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_uid, 'test_nivel', p_test, v_puntos)
          on conflict (alumno_id, motivo, referencia) do nothing;
      end if;
    end if;
  end if;
  insert into public.intentos_test (test_id, alumno_id, aciertos, total, aprobado, puntos) values (p_test, v_uid, v_aciertos, v_total, v_aprobado, v_puntos);
  return jsonb_build_object('aciertos', v_aciertos, 'total', v_total, 'aprobado', v_aprobado, 'puntos', v_puntos, 'ya_aprobado', v_ya, 'falladas', to_jsonb(v_falladas));
end $$;
revoke execute on function public.corregir_test(uuid, int[]) from public, anon;
grant execute on function public.corregir_test(uuid, int[]) to authenticated;

-- Test de ejemplo (en borrador: solo lo ve el equipo) del primer módulo, para revisarlo con Cristian
insert into public.tests (modulo_id, titulo, preguntas)
select m.id, 'Test de ' || m.titulo, $json$[
  {"p": "¿Cuál es el objetivo de Código Maestria?", "o": ["Aprender teoría de IA", "Vender Sistemas IA a negocios de EE. UU.", "Programar desde cero", "Hacer cursos de marketing"], "c": 1},
  {"p": "¿Cada cuánto se abre un módulo nuevo?", "o": ["Cada día", "Cada semana", "Cada mes", "Todos a la vez"], "c": 1},
  {"p": "¿Qué te llevas al terminar cada clase?", "o": ["Un activo concreto para tu negocio", "Nada, solo teoría", "Un diploma por clase", "Un descuento"], "c": 0},
  {"p": "¿Para qué sirve el botón «Copiar para Claude»?", "o": ["Para descargar el vídeo", "Para trabajar la clase con Claude con todo su contexto", "Para compartir en redes", "Para marcarla como vista"], "c": 1},
  {"p": "¿Cuántos días a la semana hay directo?", "o": ["Uno", "Dos", "Tres: lunes, miércoles y viernes", "Ninguno"], "c": 2},
  {"p": "¿A qué hora son los directos?", "o": ["9 AM de Nueva York", "7 PM de Nueva York", "7 PM de Madrid", "Cuando quiera cada alumno"], "c": 1},
  {"p": "¿Qué hace Maestro?", "o": ["Corrige los entregables", "Responde tus dudas del programa", "Sube los vídeos", "Cobra la cuota"], "c": 1},
  {"p": "¿Cómo se sube de nivel?", "o": ["Pagando más", "Sumando puntos: clases, entregables, directos y tests", "Por antigüedad solo", "No se puede"], "c": 1},
  {"p": "¿Cuál es el primer nivel?", "o": ["Mago", "Explorador", "Aprendiz", "Maestro"], "c": 2},
  {"p": "¿Qué es lo mejor para avanzar rápido?", "o": ["Ver todos los vídeos seguidos", "Ver la clase y hacer su tarea con Claude", "Saltarse los módulos", "Esperar a que se abra todo"], "c": 1}
]$json$::jsonb
from public.modulos m where m.slug = 'm01'
on conflict (modulo_id) do nothing;

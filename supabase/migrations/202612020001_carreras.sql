-- Carreras (mejora 17; contrato C6, oleada 2; maqueta A elegida por Cristian el 1 dic). Test express por temporadas de
-- 60 días iguales para todos (D14): 2 modos × 3 niveles; cada nivel se supera como mucho 3 veces por temporada, cada
-- vez con su rotación de preguntas; perder no gasta, pero obliga a esperar 3 min; un fallo o el tiempo es GAME OVER (D15).
-- Sin trampas (P7): el alumno no lee las preguntas; el servidor las manda de una en una, sin la correcta, con las
-- opciones barajadas, mide el tiempo con now() y suma los puntos. Las preguntas de cada temporada entran por migración
-- (scripts/carreras-a-sql.mjs) después de que Cristian las apruebe (D16). Fechas en hora de Nueva York (P13).

create table public.carreras_temporadas (
  numero int primary key check (numero > 0),
  empieza date not null,
  termina date not null,
  check (termina > empieza)
);
alter table public.carreras_temporadas enable row level security;
create policy "ver temporadas" on public.carreras_temporadas for select using ((select auth.uid()) is not null);
revoke all on public.carreras_temporadas from anon;
revoke insert, update, delete on public.carreras_temporadas from authenticated;

create table public.carreras_preguntas (
  id uuid primary key default gen_random_uuid(),
  temporada int not null references public.carreras_temporadas(numero) on delete cascade,
  modo text not null check (modo in ('superviviente', 'hardcore')),
  nivel int not null check (nivel between 1 and 3),
  rotacion int not null check (rotacion between 1 and 3),
  orden int not null check (orden > 0),
  p text not null check (char_length(p) between 5 and 400),
  o jsonb not null check (jsonb_typeof(o) = 'array' and jsonb_array_length(o) = 4),
  c int not null check (c between 0 and 3),
  fuente text,
  unique (temporada, modo, nivel, rotacion, orden)
);
-- Sin política de lectura: nadie las lee desde el navegador (ni el equipo); solo las funciones de abajo
alter table public.carreras_preguntas enable row level security;
revoke all on public.carreras_preguntas from anon, authenticated;

create table public.carreras_partidas (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  temporada int not null references public.carreras_temporadas(numero),
  modo text not null check (modo in ('superviviente', 'hardcore')),
  nivel int not null check (nivel between 1 and 3),
  rotacion int not null check (rotacion between 1 and 3),
  estado text not null default 'jugando' check (estado in ('jugando', 'superada', 'perdida')),
  pregunta int not null default 1,          -- la que está contestando (1…total)
  preguntas uuid[] not null,                -- el orden de esta partida (barajado)
  opciones int[] not null,                  -- cómo se barajaron las 4 opciones de la pregunta actual
  enviada_en timestamptz not null default now(),
  empezada_en timestamptz not null default now(),
  terminada_en timestamptz,
  motivo text check (motivo in ('tiempo', 'fallo', 'abandono'))
);
create index on public.carreras_partidas (alumno_id, temporada, modo, nivel, estado);
create unique index carreras_una_jugando on public.carreras_partidas (alumno_id) where estado = 'jugando';
alter table public.carreras_partidas enable row level security;
create policy "mis partidas" on public.carreras_partidas for select using (alumno_id = (select auth.uid()) or public.es_equipo());
revoke all on public.carreras_partidas from anon;
revoke insert, update, delete on public.carreras_partidas from authenticated;

-- Reglas de la tabla del SPEC (17): preguntas, segundos y puntos de cada modo y nivel
create function public.carrera_regla(p_modo text, p_nivel int) returns jsonb
language sql immutable set search_path = '' as $$
  select case p_modo
    when 'superviviente' then jsonb_build_object('segundos', 10, 'total', (array[5, 15, 30])[p_nivel], 'puntos', (array[50, 150, 300])[p_nivel])
    when 'hardcore'      then jsonb_build_object('segundos', 8,  'total', (array[10, 20, 40])[p_nivel], 'puntos', (array[200, 400, 800])[p_nivel])
  end
  where p_nivel between 1 and 3
$$;

-- La temporada de hoy en Nueva York (o ninguna)
create function public.carrera_temporada() returns public.carreras_temporadas
language sql stable security definer set search_path = '' as $$
  select t.* from public.carreras_temporadas t
  where (now() at time zone 'America/New_York')::date between t.empieza and t.termina
  order by t.numero desc limit 1
$$;
revoke execute on function public.carrera_temporada() from public, anon, authenticated;

-- ¿Puede jugar? Con sesión y acceso, y la sección abierta para su plan (el Club también juega, D17). Mientras la sección
-- está oculta, solo el equipo y las cuentas de prueba (para probarla antes de enseñarla)
create function public.carrera_puede() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select public.tiene_acceso(p.id) and (public.es_equipo() or p.es_prueba or public.seccion_abierta('carreras', p.plan::text))
    from public.perfiles p where p.id = (select auth.uid())), false)
$$;
revoke execute on function public.carrera_puede() from public, anon, authenticated;

-- Pregunta n de la partida, sin la correcta y con las opciones en el orden barajado
create function public.carrera_pregunta(p public.carreras_partidas) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('n', p.pregunta, 'total', array_length(p.preguntas, 1), 'p', q.p,
           'o', jsonb_build_array(q.o -> p.opciones[1], q.o -> p.opciones[2], q.o -> p.opciones[3], q.o -> p.opciones[4]),
           'segundos', (public.carrera_regla(p.modo, p.nivel) ->> 'segundos')::int)
  from public.carreras_preguntas q where q.id = p.preguntas[p.pregunta]
$$;
revoke execute on function public.carrera_pregunta(public.carreras_partidas) from public, anon, authenticated;

create function public.carrera_barajar_opciones() returns int[]
language sql volatile set search_path = '' as $$
  select array_agg(i order by random()) from generate_series(0, 3) i
$$;
revoke execute on function public.carrera_barajar_opciones() from public, anon, authenticated;

-- Estado de cada modo y nivel para quien mira: superadas en la temporada, bloqueado hasta (3 de 3) y espera (3 min)
create function public.carrera_estado() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); t public.carreras_temporadas; v_niveles jsonb := '[]';
        m text; n int; v_sup int; v_espera timestamptz; v_hay int;
begin
  if v_uid is null or not public.carrera_puede() then return null; end if;
  t := public.carrera_temporada();
  foreach m in array array['superviviente', 'hardcore'] loop
    for n in 1..3 loop
      select count(*) filter (where estado = 'superada'), max(terminada_en) filter (where estado = 'perdida') + interval '3 minutes'
        into v_sup, v_espera
        from public.carreras_partidas where alumno_id = v_uid and temporada = t.numero and modo = m and nivel = n;
      select count(*) into v_hay from public.carreras_preguntas
        where temporada = t.numero and modo = m and nivel = n and rotacion = least(v_sup + 1, 3);
      -- Entre paréntesis: «array || objeto || objeto» añadiría las reglas como otro elemento
      v_niveles := v_niveles || (jsonb_build_object('modo', m, 'nivel', n, 'superadas', coalesce(v_sup, 0),
        'bloqueado_hasta', case when v_sup >= 3 then t.termina + 1 end,
        'espera_hasta', case when v_espera > now() then v_espera end,
        'listo', v_hay >= (public.carrera_regla(m, n) ->> 'total')::int) || public.carrera_regla(m, n));
    end loop;
  end loop;
  return jsonb_build_object('ahora', now(),
    'temporada', case when t.numero is not null then jsonb_build_object('numero', t.numero, 'empieza', t.empieza, 'termina', t.termina) end,
    'niveles', v_niveles);
end $$;
revoke execute on function public.carrera_estado() from public, anon;
grant execute on function public.carrera_estado() to authenticated;

-- Empezar una partida: rotación = superadas + 1. Rechaza sin temporada, con 3 superadas, durante la espera o si la
-- rotación no tiene todas sus preguntas (P9: nunca se juega con preguntas repetidas ni a medias)
create function public.carrera_empezar(p_modo text, p_nivel int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); t public.carreras_temporadas; r jsonb := public.carrera_regla(p_modo, p_nivel);
        v_sup int; v_espera timestamptz; v_ids uuid[]; p public.carreras_partidas;
begin
  if v_uid is null or not public.carrera_puede() then raise exception 'sin_acceso' using errcode = '42501'; end if;
  if r is null then raise exception 'nivel_no_valido' using errcode = '22023'; end if;
  t := public.carrera_temporada();
  if t.numero is null then raise exception 'sin_temporada' using errcode = 'P0001'; end if;
  -- Una partida a medias se da por perdida (si no, salir y volver a entrar saltaría una pregunta difícil)
  update public.carreras_partidas set estado = 'perdida', motivo = 'abandono', terminada_en = now()
    where alumno_id = v_uid and estado = 'jugando';
  select count(*) filter (where estado = 'superada'), max(terminada_en) filter (where estado = 'perdida') + interval '3 minutes'
    into v_sup, v_espera
    from public.carreras_partidas where alumno_id = v_uid and temporada = t.numero and modo = p_modo and nivel = p_nivel;
  if v_sup >= 3 then raise exception 'nivel_completo' using errcode = 'P0001'; end if;
  if v_espera > now() then raise exception 'espera' using errcode = 'P0001'; end if;
  select array_agg(id order by random()) into v_ids from public.carreras_preguntas
    where temporada = t.numero and modo = p_modo and nivel = p_nivel and rotacion = v_sup + 1;
  if coalesce(array_length(v_ids, 1), 0) < (r ->> 'total')::int then raise exception 'sin_preguntas' using errcode = 'P0001'; end if;
  insert into public.carreras_partidas (alumno_id, temporada, modo, nivel, rotacion, preguntas, opciones)
    values (v_uid, t.numero, p_modo, p_nivel, v_sup + 1, v_ids[1:(r ->> 'total')::int], public.carrera_barajar_opciones())
    returning * into p;
  return jsonb_build_object('partida', p.id, 'pregunta', public.carrera_pregunta(p));
end $$;
revoke execute on function public.carrera_empezar(text, int) from public, anon;
grant execute on function public.carrera_empezar(text, int) to authenticated;

-- Responder: fuera de tiempo (segundos + 1,5 s de margen de red, medido en el servidor) o mal → GAME OVER. La última
-- bien → superada y sus puntos (referencia = la partida: cada superada suma, D14). No dice cuál era la correcta.
create function public.carrera_responder(p_partida uuid, p_opcion int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); p public.carreras_partidas; r jsonb; v_c int; v_puntos int;
begin
  if v_uid is null then raise exception 'sin_acceso' using errcode = '42501'; end if;
  select * into p from public.carreras_partidas where id = p_partida and alumno_id = v_uid for update;
  if not found or p.estado <> 'jugando' then raise exception 'partida_no_valida' using errcode = 'P0001'; end if;
  r := public.carrera_regla(p.modo, p.nivel);
  if now() - p.enviada_en > make_interval(secs => (r ->> 'segundos')::int + 1.5) then
    update public.carreras_partidas set estado = 'perdida', motivo = 'tiempo', terminada_en = now() where id = p.id;
    return jsonb_build_object('resultado', 'game_over', 'motivo', 'tiempo', 'n', p.pregunta);
  end if;
  select c into v_c from public.carreras_preguntas where id = p.preguntas[p.pregunta];
  if p_opcion is null or p_opcion not between 0 and 3 or p.opciones[p_opcion + 1] <> v_c then
    update public.carreras_partidas set estado = 'perdida', motivo = 'fallo', terminada_en = now() where id = p.id;
    return jsonb_build_object('resultado', 'game_over', 'motivo', 'fallo', 'n', p.pregunta);
  end if;
  if p.pregunta >= array_length(p.preguntas, 1) then
    v_puntos := (r ->> 'puntos')::int;
    update public.carreras_partidas set estado = 'superada', terminada_en = now() where id = p.id;
    insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_uid, 'carrera', p.id, v_puntos);
    return jsonb_build_object('resultado', 'superada', 'puntos', v_puntos);
  end if;
  update public.carreras_partidas set pregunta = pregunta + 1, opciones = public.carrera_barajar_opciones(), enviada_en = now()
    where id = p.id returning * into p;
  return jsonb_build_object('resultado', 'siguiente', 'pregunta', public.carrera_pregunta(p));
end $$;
revoke execute on function public.carrera_responder(uuid, int) from public, anon;
grant execute on function public.carrera_responder(uuid, int) to authenticated;

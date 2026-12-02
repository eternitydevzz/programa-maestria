-- Carreras: cierre del agujero (Cristian, 2 dic). Un alumno hizo 76 partidas en 3 horas: cada ronda tiene justo las
-- preguntas necesarias, así que repitiendo se las aprendía, y la espera de 3 min era por nivel (cambiando de nivel no
-- esperaba nunca). Ahora: 1) tras perder en CUALQUIER nivel, 3 min de espera para todos; 2) como mucho 3 partidas al día
-- (día de Nueva York) entre todos los niveles. Las partidas a medias que se dan por perdidas también cuentan.

-- Hasta cuándo espera (la última partida perdida de la temporada, en cualquier nivel, + 3 min)
create function public.carrera_espera(p_alumno uuid, p_temporada int) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select max(terminada_en) + interval '3 minutes' from public.carreras_partidas
  where alumno_id = p_alumno and temporada = p_temporada and estado = 'perdida'
$$;
revoke execute on function public.carrera_espera(uuid, int) from public, anon, authenticated;

-- Partidas empezadas hoy (día de Nueva York), en cualquier nivel
create function public.carrera_jugadas_hoy(p_alumno uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.carreras_partidas
  where alumno_id = p_alumno and (empezada_en at time zone 'America/New_York')::date = (now() at time zone 'America/New_York')::date
$$;
revoke execute on function public.carrera_jugadas_hoy(uuid) from public, anon, authenticated;

create or replace function public.carrera_estado() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); t public.carreras_temporadas; v_niveles jsonb := '[]';
        m text; n int; v_sup int; v_espera timestamptz; v_hay int; v_hoy int;
begin
  if v_uid is null or not public.carrera_puede() then return null; end if;
  t := public.carrera_temporada();
  v_espera := public.carrera_espera(v_uid, t.numero);
  v_hoy := public.carrera_jugadas_hoy(v_uid);
  foreach m in array array['superviviente', 'hardcore'] loop
    for n in 1..3 loop
      select count(*) filter (where estado = 'superada') into v_sup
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
  return jsonb_build_object('ahora', now(), 'hoy_quedan', greatest(0, 3 - v_hoy),
    'manana', ((((now() at time zone 'America/New_York')::date + 1)::timestamp) at time zone 'America/New_York'),
    'temporada', case when t.numero is not null then jsonb_build_object('numero', t.numero, 'empieza', t.empieza, 'termina', t.termina) end,
    'niveles', v_niveles);
end $$;

create or replace function public.carrera_empezar(p_modo text, p_nivel int) returns jsonb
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
  select count(*) filter (where estado = 'superada') into v_sup
    from public.carreras_partidas where alumno_id = v_uid and temporada = t.numero and modo = p_modo and nivel = p_nivel;
  if v_sup >= 3 then raise exception 'nivel_completo' using errcode = 'P0001'; end if;
  if public.carrera_jugadas_hoy(v_uid) >= 3 then raise exception 'limite_diario' using errcode = 'P0001'; end if;
  v_espera := public.carrera_espera(v_uid, t.numero);
  if v_espera > now() then raise exception 'espera' using errcode = 'P0001'; end if;
  select array_agg(id order by random()) into v_ids from public.carreras_preguntas
    where temporada = t.numero and modo = p_modo and nivel = p_nivel and rotacion = v_sup + 1;
  if coalesce(array_length(v_ids, 1), 0) < (r ->> 'total')::int then raise exception 'sin_preguntas' using errcode = 'P0001'; end if;
  insert into public.carreras_partidas (alumno_id, temporada, modo, nivel, rotacion, preguntas, opciones)
    values (v_uid, t.numero, p_modo, p_nivel, v_sup + 1, v_ids[1:(r ->> 'total')::int], public.carrera_barajar_opciones())
    returning * into p;
  return jsonb_build_object('partida', p.id, 'pregunta', public.carrera_pregunta(p));
end $$;

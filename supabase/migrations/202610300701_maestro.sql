-- Fase 6 · A3a (Maestro, plan §5.8 y técnico §8.6). Solo añade: no cambia ninguna tabla, función ni política que exista.

-- Usos del día: cuenta y descuenta en una sola sentencia (dos peticiones a la vez no se saltan el límite).
-- Devuelve los que quedan después de este, o -1 si ya no quedan. Límite por plan en ajustes.maestro_usos_dia.
create function public.consumir_mensaje_maestro() returns int
language plpgsql security definer set search_path = '' as $$
declare v_limite int; v_usados int; v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not public.tiene_acceso(v_uid) then raise exception 'sin_acceso' using errcode = '42501'; end if;
  select (valor ->> (select plan::text from public.perfiles where id = v_uid))::int into v_limite
    from public.ajustes where clave = 'maestro_usos_dia';
  if coalesce(v_limite, 0) <= 0 then return -1; end if;
  insert into public.uso_maestro as u (alumno_id, dia, mensajes) values (v_uid, public.hoy_de(v_uid), 1)
    on conflict (alumno_id, dia) do update set mensajes = u.mensajes + 1 where u.mensajes < v_limite
    returning mensajes into v_usados;
  return case when v_usados is null then -1 else v_limite - v_usados end;
end $$;

-- Para el contador de la pantalla («Te quedan 9 de 10 usos de IA hoy»): solo lee, solo lo suyo
create function public.usos_maestro_hoy() returns table (usados int, limite int)
language sql stable security definer set search_path = '' as $$
  select coalesce((select u.mensajes from public.uso_maestro u where u.alumno_id = p.id and u.dia = public.hoy_de(p.id)), 0),
         coalesce((select (a.valor ->> p.plan::text)::int from public.ajustes a where a.clave = 'maestro_usos_dia'), 0)
  from public.perfiles p where p.id = (select auth.uid()) and public.tiene_acceso(p.id)
$$;

-- Respuesta guardada por texto (de momento solo texto; Cristian, 30 oct). Respeta el plan y el drip: una respuesta unida
-- a una clase solo sale si clase_visible(); unida a un módulo, si modulo_abierto(). El umbral está en ajustes.
create function public.buscar_respuesta_guardada(q text) returns table (id uuid, respuesta text, clase_id uuid, parecido real)
language sql stable security definer set search_path = '' as $$
  select r.id, r.respuesta, r.clase_id, extensions.similarity(r.busqueda, lower(public.unaccent_inmutable(q)))
  from public.respuestas_guardadas r
  where r.estado = 'publicada'
    and (r.clase_id is null or public.clase_visible((select auth.uid()), r.clase_id))
    and (r.modulo_id is null or public.modulo_abierto((select auth.uid()), r.modulo_id))
    and public.tiene_acceso((select auth.uid()))
    and extensions.similarity(r.busqueda, lower(public.unaccent_inmutable(q)))
        >= coalesce((select (valor #>> '{}')::real from public.ajustes where clave = 'maestro_umbral_texto'), 0.45)
  order by 4 desc limit 1
$$;

-- 👍 / 👎 del alumno a una respuesta (suya): guarda «util» y, si vino de una respuesta guardada, suma a sus contadores
-- (cambiar de 👍 a 👎 resta el voto anterior)
create function public.valorar_respuesta(p_pregunta uuid, p_util boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_antes boolean; v_guardada uuid;
begin
  select util, respuesta_guardada_id into v_antes, v_guardada from public.preguntas_maestro
    where id = p_pregunta and alumno_id = (select auth.uid()) for update;
  if not found then raise exception 'no_existe' using errcode = 'P0002'; end if;
  if v_antes is not distinct from p_util then return; end if;
  update public.preguntas_maestro set util = p_util where id = p_pregunta;
  if v_guardada is not null then
    update public.respuestas_guardadas set
      util_si = greatest(0, util_si + (case when p_util then 1 else 0 end) - (case when v_antes is true then 1 else 0 end)),
      util_no = greatest(0, util_no + (case when not p_util then 1 else 0 end) - (case when v_antes is false then 1 else 0 end))
    where id = v_guardada;
  end if;
end $$;

revoke execute on function public.consumir_mensaje_maestro() from public, anon;
revoke execute on function public.usos_maestro_hoy() from public, anon;
revoke execute on function public.buscar_respuesta_guardada(text) from public, anon;
revoke execute on function public.valorar_respuesta(uuid, boolean) from public, anon;
grant execute on function public.consumir_mensaje_maestro() to authenticated;
grant execute on function public.usos_maestro_hoy() to authenticated;
grant execute on function public.buscar_respuesta_guardada(text) to authenticated;
grant execute on function public.valorar_respuesta(uuid, boolean) to authenticated;

-- Modelo de Maestro (Cristian, 30 oct: configurable, Opus 5.5 por defecto; se revisa con el coste real en la Fase C)
insert into public.ajustes (clave, valor) values ('ia_modelo_maestro', '"claude-opus-5-5"'::jsonb) on conflict (clave) do nothing;

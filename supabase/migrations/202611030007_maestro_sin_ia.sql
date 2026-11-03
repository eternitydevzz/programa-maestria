-- Maestro responde sin IA con lo que hay en las clases y en la Biblioteca (Cristian, 3 nov). En este orden:
-- respuesta guardada → contenido (clases + Biblioteca, estas funciones) → IA. Además, el equipo (admin, editor, revisor)
-- tiene los usos de IA del programa completo (antes, sin plan, le salía «0 de 0»).

-- Clases y recursos que tocan las palabras clave de la pregunta. Las palabras las limpia la app (minúsculas, sin
-- palabras vacías, como mucho 8); aquí se quitan otra vez los signos por si acaso. «aciertos» = cuántas palabras salen
-- en el título o en el texto: la app decide con eso si la respuesta sirve o pasa a la IA.
-- Respeta lo mismo que el buscador global (public.buscar): clases visibles para el alumno (plan, drip y «solo completo»);
-- el equipo ve las clases publicadas. Recursos: con acceso o del equipo, sin las «Clase» de la Biblioteca (Cristian, 3 nov).
create function public.maestro_buscar_contenido(p_palabras text[])
returns table (tipo text, titulo text, enlace text, resumen text, aciertos int, rango real)
language sql stable security definer set search_path = '' as $$
  with yo as (select (select auth.uid()) as uid, public.es_equipo() as equipo),
  pal as (
    select array_agg(distinct w) as ws
    from (select left(regexp_replace(lower(x), '[^[:alnum:]]', '', 'g'), 40) as w from unnest(p_palabras[1:8]) as x) l
    where length(w) >= 2
  ),
  consulta as (select to_tsquery('spanish', array_to_string(pal.ws, ' | ')) as tq, pal.ws from pal where pal.ws is not null),
  cl as (
    select 'clase'::text as tipo, c.titulo, '/classroom/' || m.slug || '/' || c.num as enlace, cc.resumen,
           (select count(*) from unnest(consulta.ws) w
              where cc.fts @@ plainto_tsquery('spanish', w) or to_tsvector('spanish', c.titulo) @@ plainto_tsquery('spanish', w))::int as aciertos,
           (coalesce(ts_rank(cc.fts, consulta.tq), 0) + 2 * ts_rank(to_tsvector('spanish', c.titulo), consulta.tq))::real as rango
    from public.clases c
    join public.modulos m on m.id = c.modulo_id
    left join public.clases_contenido cc on cc.clase_id = c.id, consulta, yo
    where c.estado = 'publicada' and m.estado = 'publicada'
      and (coalesce(cc.fts, ''::tsvector) || to_tsvector('spanish', c.titulo)) @@ consulta.tq
      and (yo.equipo or public.clase_visible(yo.uid, c.id))
  ),
  rs as (
    select 'recurso'::text as tipo, r.titulo, '/recursos/' || r.slug as enlace, coalesce(r.datos ->> 'd', r.datos ->> 'para') as resumen,
           (select count(*) from unnest(consulta.ws) w
              where to_tsvector('spanish', r.titulo || ' ' || coalesce(r.tema, '') || ' ' || coalesce(r.datos ->> 'd', '')) @@ plainto_tsquery('spanish', w))::int as aciertos,
           (2 * ts_rank(to_tsvector('spanish', r.titulo), consulta.tq)
              + ts_rank(to_tsvector('spanish', coalesce(r.tema, '') || ' ' || coalesce(r.datos ->> 'd', '')), consulta.tq))::real as rango
    from public.recursos r, consulta, yo
    where r.tipo <> 'Clase' and (yo.equipo or public.tiene_acceso(yo.uid))
      and to_tsvector('spanish', r.titulo || ' ' || coalesce(r.tema, '') || ' ' || coalesce(r.datos ->> 'd', '')) @@ consulta.tq
  )
  select * from (select * from cl union all select * from rs) t
  order by t.aciertos desc, t.rango desc limit 8
$$;

-- «Resúmeme el módulo X»: las clases que este alumno puede ver de ese módulo, en orden, con su resumen.
-- Mismas reglas: clase_visible para el alumno (un módulo sin abrir devuelve 0 filas); el equipo, las publicadas.
create function public.maestro_clases_modulo(p_modulo uuid)
returns table (num text, titulo text, enlace text, resumen text)
language sql stable security definer set search_path = '' as $$
  select c.num, c.titulo, '/classroom/' || m.slug || '/' || c.num, cc.resumen
  from public.clases c
  join public.modulos m on m.id = c.modulo_id
  left join public.clases_contenido cc on cc.clase_id = c.id
  where c.modulo_id = p_modulo and c.estado = 'publicada' and m.estado = 'publicada'
    and (public.es_equipo() or public.clase_visible((select auth.uid()), c.id))
  order by c.orden
$$;

revoke execute on function public.maestro_buscar_contenido(text[]) from public, anon;
revoke execute on function public.maestro_clases_modulo(uuid) from public, anon;
grant execute on function public.maestro_buscar_contenido(text[]) to authenticated;
grant execute on function public.maestro_clases_modulo(uuid) to authenticated;

-- Usos de IA del equipo: si no tiene plan, los del programa completo (Cristian, 3 nov). Misma firma y permisos.
create or replace function public.consumir_mensaje_maestro() returns int
language plpgsql security definer set search_path = '' as $$
declare v_limite int; v_usados int; v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not public.tiene_acceso(v_uid) then raise exception 'sin_acceso' using errcode = '42501'; end if;
  select coalesce((a.valor ->> p.plan::text)::int, case when public.es_equipo() then (a.valor ->> 'completo')::int end) into v_limite
    from public.ajustes a, public.perfiles p where a.clave = 'maestro_usos_dia' and p.id = v_uid;
  if coalesce(v_limite, 0) <= 0 then return -1; end if;
  insert into public.uso_maestro as u (alumno_id, dia, mensajes) values (v_uid, public.hoy_de(v_uid), 1)
    on conflict (alumno_id, dia) do update set mensajes = u.mensajes + 1 where u.mensajes < v_limite
    returning mensajes into v_usados;
  return case when v_usados is null then -1 else v_limite - v_usados end;
end $$;

create or replace function public.usos_maestro_hoy() returns table (usados int, limite int)
language sql stable security definer set search_path = '' as $$
  select coalesce((select u.mensajes from public.uso_maestro u where u.alumno_id = p.id and u.dia = public.hoy_de(p.id)), 0),
         coalesce((select coalesce((a.valor ->> p.plan::text)::int, case when public.es_equipo() then (a.valor ->> 'completo')::int end)
                     from public.ajustes a where a.clave = 'maestro_usos_dia'), 0)
  from public.perfiles p where p.id = (select auth.uid()) and public.tiene_acceso(p.id)
$$;

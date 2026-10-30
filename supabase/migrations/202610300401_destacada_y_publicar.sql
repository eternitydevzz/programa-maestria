-- Fase 3 · entrega 4 (A2). Solo añade: no cambia ninguna tabla, función ni política que ya exista.

-- 1) Clase destacada de Inicio (contrato 4 del plan técnico §2.1). La elige el admin («Destacar en Inicio») y se guarda
--    en ajustes.clase_destacada = {"clase_id": "<uuid>"} (por id: el número cambia al reordenar). ajustes solo la lee el
--    equipo («equipo lee ajustes»), así que el alumno la pide con esta función, que devuelve SOLO ese id (o null) y no
--    cambia esa política. Si al alumno no le toca verla, Inicio enseña la de por defecto (src/lib/contenido/inicio.ts).
create function public.clase_destacada() returns uuid
language sql stable security definer set search_path = '' as $$
  select case when valor->>'clase_id' ~ '^[0-9a-fA-F-]{36}$' then (valor->>'clase_id')::uuid end
  from public.ajustes where clave = 'clase_destacada'
$$;
revoke execute on function public.clase_destacada() from public, anon;
grant execute on function public.clase_destacada() to authenticated;

-- 2) «Publicar módulo completo» (Cristian, 30 oct: todas sus clases en borrador, con confirmación y «Deshacer»).
--    security invoker: la RLS «editor y admin escriben» de modulos y clases sigue mandando; la comprobación del rol solo da
--    un error más claro. En una transacción: el módulo pasa a publicado y sus clases en borrador también. Devuelve lo
--    necesario para deshacer: qué clases publicó y si el módulo estaba en borrador.
create function public.publicar_modulo(p_modulo uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_estado text;
  v_clases uuid[];
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  select estado::text into v_estado from public.modulos where id = p_modulo for update;
  if v_estado is null then
    raise exception 'no_existe' using errcode = 'P0002';
  end if;
  with cambiadas as (
    update public.clases set estado = 'publicada'
    where modulo_id = p_modulo and estado = 'borrador'
    returning id
  )
  select coalesce(array_agg(id), '{}') into v_clases from cambiadas;
  if v_estado = 'borrador' then
    update public.modulos set estado = 'publicada' where id = p_modulo;
  end if;
  return jsonb_build_object('clases', to_jsonb(v_clases), 'modulo_estaba_en_borrador', v_estado = 'borrador');
end $$;

-- «Deshacer» de lo anterior: vuelve a borrador SOLO las clases de ese módulo que se publicaron (y el módulo si estaba)
create function public.deshacer_publicar_modulo(p_modulo uuid, p_clases uuid[], p_modulo_a_borrador boolean) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_n int;
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  update public.clases set estado = 'borrador'
  where modulo_id = p_modulo and id = any (coalesce(p_clases, '{}')) and estado = 'publicada';
  get diagnostics v_n = row_count;
  if p_modulo_a_borrador then
    update public.modulos set estado = 'borrador' where id = p_modulo;
  end if;
  return v_n;
end $$;

revoke execute on function public.publicar_modulo(uuid) from public, anon;
revoke execute on function public.deshacer_publicar_modulo(uuid, uuid[], boolean) from public, anon;
grant execute on function public.publicar_modulo(uuid) to authenticated;
grant execute on function public.deshacer_publicar_modulo(uuid, uuid[], boolean) to authenticated;

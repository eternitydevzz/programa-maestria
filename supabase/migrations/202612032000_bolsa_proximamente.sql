-- Bolsa de trabajo (rebranding, Cristian 3 dic): ofertas «Próximamente» (se ven, pero aún no admiten postulaciones)
-- y el historial de proyectos terminados de la comunidad (quién lo hizo, cuánto tardó y sus puntos).

alter table public.bolsa_ofertas add column proximamente boolean not null default false;

-- No se puede postular a una oferta «Próximamente»
drop policy "postularme" on public.bolsa_postulaciones;
create policy "postularme" on public.bolsa_postulaciones for insert with check (
  alumno_id = (select auth.uid()) and public.tiene_extra('bolsa')
  and exists (select 1 from public.bolsa_ofertas o where o.id = oferta_id and o.activa and not o.proximamente));

-- guardar_oferta: igual que en 202612021500_oleada4.sql, más el campo proximamente
create or replace function public.guardar_oferta(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_suma int; v_n int; f jsonb; i int := 0;
begin
  if coalesce(public.mi_rol() in ('admin','revisor'), false) is not true then raise exception 'sin_permiso' using errcode = '42501'; end if;
  select coalesce(sum((x ->> 'puntos')::int), 0), count(*) into v_suma, v_n from jsonb_array_elements(coalesce(p -> 'fases', '[]')) x;
  if v_n = 0 or v_suma <> 800 then raise exception 'fases_no_suman_800' using errcode = '22023'; end if;
  if v_id is null then
    insert into public.bolsa_ofertas (titulo, subtitulo, info, activa, proximamente)
    values (p ->> 'titulo', coalesce(p ->> 'subtitulo', ''), coalesce(p ->> 'info', ''), coalesce((p ->> 'activa')::boolean, true),
            coalesce((p ->> 'proximamente')::boolean, false)) returning id into v_id;
  else
    update public.bolsa_ofertas set titulo = p ->> 'titulo', subtitulo = coalesce(p ->> 'subtitulo', ''), info = coalesce(p ->> 'info', ''),
      activa = coalesce((p ->> 'activa')::boolean, true), proximamente = coalesce((p ->> 'proximamente')::boolean, false) where id = v_id;
    if not found then raise exception 'no_existe' using errcode = '22023'; end if;
    if exists (select 1 from public.bolsa_postulaciones where oferta_id = v_id) then
      if (select jsonb_agg(jsonb_build_object('nombre', nombre, 'puntos', puntos) order by orden) from public.bolsa_fases where oferta_id = v_id)
         is distinct from (select jsonb_agg(jsonb_build_object('nombre', x ->> 'nombre', 'puntos', (x ->> 'puntos')::int)) from jsonb_array_elements(p -> 'fases') x) then
        raise exception 'fases_con_postulaciones' using errcode = '22023';
      end if;
      return v_id;
    end if;
    delete from public.bolsa_fases where oferta_id = v_id;
  end if;
  for f in select * from jsonb_array_elements(p -> 'fases') loop
    i := i + 1;
    insert into public.bolsa_fases (oferta_id, orden, nombre, puntos) values (v_id, i, f ->> 'nombre', (f ->> 'puntos')::int);
  end loop;
  return v_id;
end $$;
revoke execute on function public.guardar_oferta(jsonb) from public, anon;
grant execute on function public.guardar_oferta(jsonb) to authenticated;

-- Historial «Proyectos terminados»: postulaciones con todas sus fases aprobadas. Nombre corto (Saúl R.), los días desde
-- la postulación hasta la última fase aprobada y los puntos de sus fases. Lo ven quienes tienen la Bolsa y el equipo.
create function public.bolsa_terminados() returns table (oferta text, alumno text, empezado timestamptz, terminado timestamptz, puntos int)
language sql stable security definer set search_path = '' as $$
  select o.titulo, public.nombre_corto(pe.nombre), p.fecha, max(a.fecha), sum(f.puntos)::int
  from public.bolsa_postulaciones p
  join public.bolsa_ofertas o on o.id = p.oferta_id
  join public.perfiles pe on pe.id = p.alumno_id
  join public.bolsa_fases f on f.oferta_id = p.oferta_id
  join public.bolsa_fases_alumno a on a.postulacion_id = p.id and a.fase_id = f.id and a.estado = 'aprobada'
  where public.es_equipo() or public.tiene_extra('bolsa')
  group by o.id, o.titulo, pe.nombre, p.id, p.fecha
  having count(*) = (select count(*) from public.bolsa_fases f2 where f2.oferta_id = p.oferta_id)
  order by max(a.fecha) desc
  limit 50 $$;
revoke execute on function public.bolsa_terminados() from public, anon;
grant execute on function public.bolsa_terminados() to authenticated;

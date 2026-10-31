-- Fase 7 (B3): directos L/X/V y sus asistencias (plan §7.8 y §8.6b; técnico §3.2, §3.5 y §8.8). Solo añade.
-- El enlace de la sala NUNCA llega al navegador del alumno: RLS no oculta columnas, así que la de enlace_sala no se
-- concede a «authenticated» (solo el equipo la lee, por directos_equipo()); el alumno la recibe de /api/directos/[id]/unirme
-- y solo dentro de la ventana. Sin enlace propio, el de ajustes.directos (Cristian, 31 oct).

create table public.directos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 2 and 120),
  tipo text not null default 'semanal' check (tipo in ('semanal','especial')),
  host text check (char_length(host) <= 80),
  inicio timestamptz not null,
  duracion_min int not null default 60 check (duracion_min between 15 and 240),
  enlace_sala text check (enlace_sala ~ '^https://' and char_length(enlace_sala) <= 500),   -- null = el de ajustes.directos
  modulo_id uuid references public.modulos(id) on delete set null,
  grabacion_bunny_id text check (char_length(grabacion_bunny_id) <= 80),
  descripcion text check (char_length(descripcion) <= 1000),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger directos_actualizado before update on public.directos for each row execute function public.poner_actualizado_en();
create index on public.directos (inicio);

create table public.asistencias_directo (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  directo_id uuid references public.directos(id) on delete cascade,
  que_quiere_ver text not null check (char_length(que_quiere_ver) between 3 and 500),
  fecha timestamptz not null default now(),
  primary key (alumno_id, directo_id)
);

alter table public.directos enable row level security;
alter table public.asistencias_directo enable row level security;
create policy "directos completo" on public.directos for select using (public.es_equipo() or public.tiene_extra('directos'));
create policy "admin escribe directos" on public.directos for all using (public.es_admin()) with check (public.es_admin());
create policy "mis asistencias" on public.asistencias_directo for select using (alumno_id = (select auth.uid()) or public.es_equipo());
-- (las asistencias las inserta /api/directos/[id]/unirme con la clave del servidor, después de comprobarlo todo)

-- Columnas: el alumno no puede pedir enlace_sala; el admin escribe todas
revoke all on public.directos, public.asistencias_directo from anon;
revoke select, insert, update, delete on public.directos from authenticated;
grant select (id, titulo, tipo, host, inicio, duracion_min, modulo_id, grabacion_bunny_id, descripcion) on public.directos to authenticated;
grant insert, update, delete on public.directos to authenticated;    -- RLS: solo el admin
revoke insert, update, delete on public.asistencias_directo from authenticated;

-- El panel lee los directos con su enlace y cuántos entraron (solo el equipo)
create function public.directos_equipo(p_desde timestamptz, p_hasta timestamptz) returns table (
  id uuid, titulo text, tipo text, host text, inicio timestamptz, duracion_min int, enlace_sala text, modulo_id uuid,
  grabacion_bunny_id text, descripcion text, entraron int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_equipo() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  return query
  select d.id, d.titulo, d.tipo, d.host, d.inicio, d.duracion_min, d.enlace_sala, d.modulo_id, d.grabacion_bunny_id, d.descripcion,
         (select count(*) from public.asistencias_directo a where a.directo_id = d.id)::int
  from public.directos d where d.inicio >= p_desde and d.inicio < p_hasta order by d.inicio;
end $$;
revoke execute on function public.directos_equipo(timestamptz, timestamptz) from public, anon;
grant execute on function public.directos_equipo(timestamptz, timestamptz) to authenticated;

-- +20 al entrar a un directo, una vez por directo (puntos: unique por alumno, motivo y referencia)
create function public.puntos_por_directo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.sumar_puntos(new.alumno_id, 'directo', new.directo_id);
  return null;
end $$;
create trigger puntos_por_directo after insert on public.asistencias_directo for each row execute function public.puntos_por_directo();
revoke execute on function public.puntos_por_directo() from public, anon, authenticated;

-- Ajustes de los directos: L/X/V a las 7 PM de Nueva York, 60 min, enlace de la sala por defecto (vacío = «La sala
-- todavía no está lista»)
insert into public.ajustes (clave, valor) values
  ('directos', '{"dias":[1,3,5],"hora":"19:00","zona":"America/New_York","duracion_min":60,"enlace_sala":null,"titulo":"Directo L · X · V"}'::jsonb)
on conflict (clave) do nothing;

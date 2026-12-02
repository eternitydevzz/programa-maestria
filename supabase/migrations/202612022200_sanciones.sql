-- Sanciones (Cristian, 2 dic): cuando el equipo quita puntos por usar un fallo de las reglas, el alumno ve un popup
-- (una sola vez, hasta pulsar «Entendido») con lo que pasó y lo que se le quitó. Las crea el admin o el servidor.
create table public.sanciones (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  motivo text not null check (motivo in ('carreras')),
  puntos int not null check (puntos >= 0),
  partidas int not null default 0 check (partidas >= 0),
  fecha timestamptz not null default now(),
  vista_en timestamptz
);
create index on public.sanciones (alumno_id) where vista_en is null;
alter table public.sanciones enable row level security;
revoke all on public.sanciones from anon;
create policy "mis sanciones" on public.sanciones for select using (alumno_id = (select auth.uid()) or public.es_equipo());
create policy "admin sanciona" on public.sanciones for all using (public.es_admin()) with check (public.es_admin());

-- «Entendido»: solo marca como vista la suya (el alumno no toca nada más de la fila)
create function public.ver_sancion(p_id uuid) returns void language sql security definer set search_path = '' as $$
  update public.sanciones set vista_en = now() where id = p_id and alumno_id = (select auth.uid()) and vista_en is null $$;
revoke execute on function public.ver_sancion(uuid) from public, anon;
grant execute on function public.ver_sancion(uuid) to authenticated;

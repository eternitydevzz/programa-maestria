-- Fase 5 (B2): anuncios (plan §8.6 y maqueta panel-gestion.html?tab=anuncios). Con título, como la maqueta (Cristian,
-- 31 oct); salen solo en Inicio. Solo añade.

create table public.anuncios (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 2 and 120),
  texto text not null check (char_length(texto) between 2 and 600),
  enlace text check (enlace ~ '^(https://|/)' and char_length(enlace) <= 500),   -- https:// o una ruta interna (/classroom/…)
  desde timestamptz not null default now(),
  hasta timestamptz,
  activo boolean not null default true,
  creado_por uuid references public.perfiles(id),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (hasta is null or hasta > desde)
);
create trigger anuncios_actualizado before update on public.anuncios for each row execute function public.poner_actualizado_en();
create index on public.anuncios (activo, desde desc);

alter table public.anuncios enable row level security;
-- El alumno con acceso lee los activos y en fecha; el admin, todos y los escribe
create policy "anuncios activos" on public.anuncios for select using (
  activo and desde <= now() and (hasta is null or hasta > now()) and public.tiene_acceso((select auth.uid())));
create policy "admin lee anuncios"     on public.anuncios for select using (public.es_admin());
create policy "admin escribe anuncios" on public.anuncios for all using (public.es_admin()) with check (public.es_admin());
revoke all on public.anuncios from anon;

-- Fase 2 · La página de clase completa (plan técnico §3.2 y §3.7): skills, archivos, recursos relacionados, pasos
-- marcables y notas, y los buckets privados de Storage. Lo protegido solo se lee si clase_visible().

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  clase_id uuid not null references public.clases(id) on delete cascade,
  nombre text not null,
  descripcion text,
  formato text not null check (formato in ('skill_md','texto','ambos')),
  skill_md text,
  texto_pegar text,
  orden int not null
);
create table public.archivos (
  id uuid primary key default gen_random_uuid(),
  clase_id uuid not null references public.clases(id) on delete cascade,
  nombre text not null,
  ruta text not null,                 -- dentro del bucket archivos-clase
  tipo text not null,
  tamano bigint not null check (tamano > 0 and tamano <= 52428800),
  orden int not null default 0
);
create table public.recursos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  titulo text not null,
  tema text,
  datos jsonb not null default '{}',
  fts tsvector generated always as (to_tsvector('spanish', titulo || ' ' || coalesce(tema, ''))) stored
);
create table public.clase_recursos (
  clase_id uuid references public.clases(id) on delete cascade,
  recurso_id uuid references public.recursos(id) on delete cascade,
  orden int not null,
  primary key (clase_id, recurso_id)
);
create table public.pasos_hechos (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  clase_id uuid references public.clases(id) on delete cascade,
  indice int not null check (indice between 0 and 99),
  primary key (alumno_id, clase_id, indice)
);
create table public.notas (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  clase_id uuid references public.clases(id) on delete cascade,
  texto text not null check (char_length(texto) <= 20000),
  actualizada_en timestamptz not null default now(),
  primary key (alumno_id, clase_id)
);
create index on public.skills (clase_id, orden);
create index on public.archivos (clase_id, orden);
create index on public.recursos using gin (fts);

alter table public.skills         enable row level security;
alter table public.archivos       enable row level security;
alter table public.recursos       enable row level security;
alter table public.clase_recursos enable row level security;
alter table public.pasos_hechos   enable row level security;
alter table public.notas          enable row level security;

create policy "skills si visible"   on public.skills   for select using (public.es_equipo() or public.clase_visible((select auth.uid()), clase_id));
create policy "archivos si visible" on public.archivos for select using (public.es_equipo() or public.clase_visible((select auth.uid()), clase_id));
-- Los recursos (copiados de la Biblioteca) los ven los dos planes con acceso (§7.20)
create policy "recursos con acceso" on public.recursos for select using (public.es_equipo() or public.tiene_acceso((select auth.uid())));
create policy "relacionados si visible" on public.clase_recursos for select using (public.es_equipo() or public.clase_visible((select auth.uid()), clase_id));
create policy "editor y admin escriben" on public.skills         for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.archivos       for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.recursos       for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.clase_recursos for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "mis pasos" on public.pasos_hechos for all using (alumno_id = (select auth.uid()))
  with check (alumno_id = (select auth.uid()) and public.clase_visible((select auth.uid()), clase_id));
-- Las notas son solo del alumno: nadie más las lee, ni el admin
create policy "mis notas" on public.notas for all using (alumno_id = (select auth.uid()))
  with check (alumno_id = (select auth.uid()) and public.clase_visible((select auth.uid()), clase_id));

-- Storage (§3.7): todos privados menos las portadas. Nadie sube desde el navegador: lo hace el servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('archivos-clase', 'archivos-clase', false, 52428800, null),
  ('fotos-perfil',   'fotos-perfil',   false, 5242880,  array['image/webp']),
  ('certificados',   'certificados',   false, 2097152,  array['application/pdf']),
  ('portadas',       'portadas',       true,  1048576,  array['image/webp'])
on conflict (id) do nothing;
-- Sin políticas sobre storage.objects para alumnos: los archivos se sirven con URL firmada de 60 s
-- desde /api/archivos/[id] después de comprobar clase_visible(), y las fotos las sube y lee el servidor.

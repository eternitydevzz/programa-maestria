-- Pieza 2 del plan del 27 nov (Jose): antes de usar la plataforma, el alumno mete sus datos y, si es del completo
-- (Grupal o VIP, lo elige él), firma su contrato dentro de la app. Sin contrato no entra. Solo añade tablas y un bucket.
-- Nadie escribe desde el navegador: lo hace el servidor (clienteAdmin) después de validar con Zod, como los certificados.

create table public.onboarding (
  alumno_id uuid primary key references public.perfiles(id) on delete cascade,
  nombre_completo text not null check (char_length(nombre_completo) between 3 and 120),
  whatsapp text check (char_length(whatsapp) <= 30),
  pais text check (char_length(pais) <= 60),
  direccion text check (char_length(direccion) <= 160),
  ciudad text check (char_length(ciudad) <= 80),
  region text check (char_length(region) <= 80),
  codigo_postal text check (char_length(codigo_postal) <= 20),
  compra_como text not null check (compra_como in ('persona', 'empresa')),
  empresa_nombre text check (char_length(empresa_nombre) <= 120),
  empresa_cargo text check (char_length(empresa_cargo) <= 80),
  mayor_edad boolean not null check (mayor_edad),                           -- el contrato exige ser mayor de 18
  programa text check (programa in ('grupal', 'vip')),                     -- null para el Club (no firma contrato)
  forma_pago text check (forma_pago in ('unico', 'plazos')),
  datos_en timestamptz,                                                     -- cuándo terminó el paso 1
  agencia_vista_en timestamptz,                                             -- cuándo pasó el paso 3 («Tu agencia»)
  actualizado_en timestamptz not null default now(),
  check (compra_como = 'persona' or (empresa_nombre is not null and char_length(trim(empresa_nombre)) >= 2))
);
create trigger onboarding_actualizado before update on public.onboarding for each row execute function public.poner_actualizado_en();
alter table public.onboarding enable row level security;
create policy "mi onboarding" on public.onboarding for select using (alumno_id = (select auth.uid()) or public.es_equipo());
revoke all on public.onboarding from anon;
revoke insert, update, delete on public.onboarding from authenticated;

create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  programa text not null check (programa in ('grupal', 'vip')),
  version text not null check (char_length(version) between 2 and 40),
  texto_sha256 text not null check (texto_sha256 ~ '^[0-9a-f]{64}$'),      -- resumen del texto exacto firmado
  anexo jsonb not null,                                                      -- el Anexo A tal como se firmó
  nombre_firma text not null check (char_length(nombre_firma) between 3 and 120),
  ip text not null check (char_length(ip) <= 64),
  navegador text not null check (char_length(navegador) <= 400),
  firmado_en timestamptz not null default now(),
  ruta_pdf text,                                                             -- se genera al firmar o al descargar
  vigente boolean not null default true
);
create unique index contratos_un_vigente on public.contratos (alumno_id) where vigente;
create index on public.contratos (alumno_id, firmado_en desc);
alter table public.contratos enable row level security;
create policy "mis contratos" on public.contratos for select using (alumno_id = (select auth.uid()) or public.es_equipo());
revoke all on public.contratos from anon;
revoke insert, update, delete on public.contratos from authenticated;

-- PDF firmados: privados; se sirven con URL firmada de 60 s desde /api/contratos/[id]/pdf (como los certificados)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('contratos', 'contratos', false, 2097152, array['application/pdf'])
on conflict (id) do nothing;

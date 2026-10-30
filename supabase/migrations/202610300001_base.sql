-- Fase 1 · Base: extensiones, tipos, funciones de apoyo y tablas (plan técnico §3.1–§3.3).
-- Solo lo que usa la Fase 1; el resto de tablas llega en su fase con su propia migración.

create extension if not exists pg_trgm  with schema extensions;   -- parecido de palabras (Maestro, buscador)
create extension if not exists unaccent with schema extensions;   -- buscar sin tildes

create type public.rol_usuario       as enum ('alumno','editor','revisor','admin');
create type public.plan_alumno       as enum ('membresia','completo');
create type public.estado_acceso     as enum ('activo','aviso_impago','cancela_al_final','pausado','baja');
create type public.origen_alta       as enum ('stripe','solicitud','manual','gratis');
create type public.estado_solicitud  as enum ('sin_verificar','pendiente','aprobada','rechazada');
create type public.estado_publica    as enum ('borrador','publicada');
create type public.estado_produccion as enum ('pendiente','en_guion','agendada','grabada','en_edicion','publicada');
create type public.estado_cola       as enum ('pendiente','enviado','error');

-- unaccent() no es immutable y Postgres no deja usarla en columnas generadas ni índices: se envuelve
create function public.unaccent_inmutable(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, t)
$$;

create function public.poner_actualizado_en() returns trigger language plpgsql set search_path = '' as $$
begin new.actualizado_en := now(); return new; end $$;

-- Personas -------------------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 80),
  email text not null unique,
  whatsapp text,
  foto_url text,
  tratamiento text check (tratamiento in ('masculino','femenino')),   -- lo elige en la bienvenida
  zona_horaria text not null default 'America/New_York',              -- de su navegador
  rol public.rol_usuario not null default 'alumno',
  plan public.plan_alumno,                                            -- null para el equipo
  estado public.estado_acceso not null default 'activo',
  fecha_alta timestamptz not null default now(),                      -- el drip cuenta desde aquí; no cambia al subir de plan ni al renovar
  acceso_hasta timestamptz,                                           -- fin del completo, de una cancelación o de un acceso gratis
  acceso_gratis boolean not null default false,
  origen public.origen_alta not null,
  stripe_customer_id text unique,
  github_usuario text,
  github_estado text not null default 'sin_pedir' check (github_estado in ('sin_pedir','invitado','dentro','sacado')),
  ultimo_acceso timestamptz,
  tour_visto boolean not null default false,
  avisos_email boolean not null default true,
  email_rebota boolean not null default false,
  via_club boolean not null default false,   -- terminó el completo y paga el Club: plan sigue 'completo', sin acceso_hasta
  es_prueba boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (rol <> 'alumno' or plan is not null)                          -- todo alumno tiene plan
);
create trigger perfiles_actualizado before update on public.perfiles for each row execute function public.poner_actualizado_en();

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  email text not null,
  whatsapp text,
  respuestas jsonb not null default '{}',
  estado public.estado_solicitud not null default 'sin_verificar',
  codigo_hash text,                 -- sha256(código + secreto); el código nunca se guarda en claro
  codigo_caduca timestamptz,        -- 15 minutos
  intentos_codigo int not null default 0 check (intentos_codigo between 0 and 5),
  reenvios int not null default 0,
  ultimo_reenvio timestamptz,
  email_verificado_en timestamptz,
  plan_asignado public.plan_alumno,
  acceso_hasta timestamptz,
  motivo_rechazo text,
  revisada_por uuid references public.perfiles(id),
  revisada_en timestamptz,
  es_prueba boolean not null default false,
  creado_en timestamptz not null default now()
);
create unique index solicitudes_email_abierta on public.solicitudes (lower(email)) where estado in ('sin_verificar','pendiente');

-- Contenido ------------------------------------------------------------------
create table public.modulos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  codigo text not null unique,
  titulo text not null,
  descripcion text,
  fase smallint check (fase between 0 and 4),
  portada text,
  orden int not null,
  oculto boolean not null default false,
  en_membresia boolean not null default true,
  en_completo boolean not null default true,
  drip_membresia_semana int not null default 1 check (drip_membresia_semana >= 1),
  drip_completo_semana  int not null default 1 check (drip_completo_semana  >= 1),
  desbloqueo_fecha date,                         -- si se pone, manda sobre la semana
  es_bonus boolean not null default false,       -- B01: tarjeta que enlaza a Grabaciones
  enlace text,
  estado public.estado_publica not null default 'borrador',
  actualizado_en timestamptz not null default now()
);
create trigger modulos_actualizado before update on public.modulos for each row execute function public.poner_actualizado_en();

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos(id) on delete cascade,
  nombre text not null,
  orden int not null
);

create table public.sistemas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  titulo text not null,
  resumen text not null,
  nivel text not null check (nivel in ('Inicial','Intermedio','Avanzado')),
  plataforma text not null,
  tiempo_instalacion text not null,
  stack text[] not null default '{}',
  repo_nombre text not null,
  portada text,
  video_bunny_id text,
  guia jsonb not null,                           -- forma GuiaVisual de src/lib/tipos.ts
  orden int not null,
  estado public.estado_publica not null default 'borrador',
  aperturas int not null default 0
);

-- Una clase: lo que ve todo el que ve el módulo (lista, candados) ...
create table public.clases (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos(id) on delete cascade,   -- repetido para que RLS no una con grupos
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  num text not null,
  titulo text not null,
  tipo text not null check (tipo in ('grabada','recurso','en_vivo')),
  activo text,                                   -- "Activo que te llevas"
  duracion_min int,
  orden int not null,
  estado public.estado_publica not null default 'borrador',
  estado_produccion public.estado_produccion not null default 'pendiente',
  solo_completo boolean not null default false,  -- se marca a mano; una clase nueva entra en false
  sistema_id uuid references public.sistemas(id),
  actualizado_en timestamptz not null default now(),
  unique (modulo_id, num)
);
create trigger clases_actualizado before update on public.clases for each row execute function public.poner_actualizado_en();

-- ... y lo que se protege (solo si clase_visible): RLS no oculta columnas, por eso va en otra tabla
create table public.clases_contenido (
  clase_id uuid primary key references public.clases(id) on delete cascade,
  bunny_video_id text,
  resumen text,
  transcripcion text,
  checklist jsonb not null default '[]',
  diagrama jsonb,
  prompts jsonb not null default '[]',
  tu_tarea text,
  rubrica text[] not null default '{}',
  fts tsvector generated always as (
    setweight(to_tsvector('spanish', coalesce(resumen,'')), 'A') ||
    setweight(to_tsvector('spanish', coalesce(transcripcion,'')), 'C')
  ) stored
);

-- Lo de cada alumno ----------------------------------------------------------
create table public.progreso (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  clase_id uuid references public.clases(id) on delete cascade,
  completada_en timestamptz not null default now(),
  primary key (alumno_id, clase_id)
);

-- Colas y sistema ------------------------------------------------------------
create table public.emails_salida (
  id uuid primary key default gen_random_uuid(),
  para text not null,
  tipo int not null,
  clave_unica text not null unique,
  datos jsonb not null,
  estado public.estado_cola not null default 'pendiente',
  intentos int not null default 0,
  resend_id text,
  error text,
  enviar_desde timestamptz not null default now(),
  fecha timestamptz not null default now()
);
create table public.eventos_ghl (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,
  datos jsonb not null,
  estado public.estado_cola not null default 'pendiente',
  intentos int not null default 0,
  error text,
  fecha timestamptz not null default now()
);
create table public.limites (clave text primary key, ventana_inicio timestamptz not null, intentos int not null);
create table public.ajustes (
  clave text primary key,
  valor jsonb not null,
  actualizado_por uuid references public.perfiles(id),
  actualizado_en timestamptz not null default now()
);
create table public.auditoria (
  id bigint generated always as identity primary key,
  quien uuid references public.perfiles(id),
  accion text not null,
  objeto text not null,
  antes jsonb,
  despues jsonb,
  fecha timestamptz not null default now()
);

-- Índices (§3.3, los de las tablas de esta fase) --------------------------------
create index on public.clases (modulo_id, orden);
create index on public.clases (grupo_id, orden);
create index on public.grupos (modulo_id, orden);
create index on public.clases_contenido using gin (fts);
create index on public.progreso (clase_id);
create index on public.emails_salida (estado, enviar_desde) where estado = 'pendiente';
create index on public.eventos_ghl (estado, fecha) where estado = 'pendiente';
create index on public.perfiles (rol, plan, estado);
create index on public.solicitudes (estado, creado_en);

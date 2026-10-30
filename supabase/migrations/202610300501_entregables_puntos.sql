-- Fase 4 (B1): entregables, puntos y notificaciones (plan técnico §3.1, §3.2, §3.3 y §3.5). Solo añade.
-- Decisiones de Cristian (30 oct): la pre-revisión de la IA va en una tabla aparte que solo leen revisor y admin
-- (RLS no oculta columnas: en entregables la leería el alumno); se puede reenviar tras «A corregir», con historial.

create type public.estado_entregable as enum ('enviado','aprobado','a_corregir');
create type public.motivo_puntos     as enum ('clase','modulo','entregable_enviado','entregable_aprobado','directo','comentario','ajuste_admin');

-- Cada envío es una fila (historial). Solo uno esperando revisión por clase; tras «Aprobado», ninguno más (trigger, 0502)
create table public.entregables (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  clase_id uuid not null references public.clases(id),
  texto text check (char_length(texto) between 1 and 10000),
  enlace text check (enlace ~ '^https://' and char_length(enlace) <= 2000),
  estado public.estado_entregable not null default 'enviado',
  feedback text check (char_length(feedback) <= 5000),
  revisado_por uuid references public.perfiles(id),
  revisado_en timestamptz,
  creado_en timestamptz not null default now(),
  check (texto is not null or enlace is not null)
);
create unique index entregables_uno_pendiente on public.entregables (alumno_id, clase_id) where estado = 'enviado';
create index on public.entregables (estado, creado_en);
create index on public.entregables (alumno_id, clase_id);

-- La pista de la IA según la rúbrica: solo para el revisor (el revisor decide, la IA solo propone)
create table public.entregables_prerevision (
  entregable_id uuid primary key references public.entregables(id) on delete cascade,
  resultado jsonb not null,             -- {"criterios":[{"criterio","valoracion":"cumple|a_medias|no_cumple|sin_evaluar","nota"}],"resumen"}
  modelo text not null,
  creado_en timestamptz not null default now()
);

create table public.puntos (
  id bigint generated always as identity primary key,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  motivo public.motivo_puntos not null,
  referencia uuid not null,             -- clase, módulo, directo… (entregables: la clase, para que un reenvío no sume otra vez)
  puntos int not null,
  fecha timestamptz not null default now(),
  unique (alumno_id, motivo, referencia)   -- nada suma dos veces
);
create index on public.puntos (alumno_id, fecha desc);
create index on public.puntos (fecha);

create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null,
  texto text not null,
  enlace text,
  leida boolean not null default false,
  fecha timestamptz not null default now()
);
create index on public.notificaciones (alumno_id, leida, fecha desc);

-- Módulos ya avisados a cada alumno (email 9 y notificación): el cron del drip no repite
create table public.modulos_avisados (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  modulo_id uuid references public.modulos(id) on delete cascade,
  fecha timestamptz not null default now(),
  primary key (alumno_id, modulo_id)
);

-- RLS: sin política = sin acceso ------------------------------------------------------------
alter table public.entregables             enable row level security;
alter table public.entregables_prerevision enable row level security;
alter table public.puntos                  enable row level security;
alter table public.notificaciones          enable row level security;
alter table public.modulos_avisados        enable row level security;

create policy "mis entregables"   on public.entregables for select using (alumno_id = (select auth.uid()));
create policy "enviar entregable" on public.entregables for insert with check (
  alumno_id = (select auth.uid()) and public.tiene_extra('entregables') and public.clase_visible((select auth.uid()), clase_id));
create policy "revisor y admin leen"    on public.entregables for select using (public.mi_rol() in ('revisor','admin'));
create policy "revisor y admin revisan" on public.entregables for update using (public.mi_rol() in ('revisor','admin'))
  with check (public.mi_rol() in ('revisor','admin'));
create policy "revisor y admin leen" on public.entregables_prerevision for select using (public.mi_rol() in ('revisor','admin'));
create policy "mis puntos"   on public.puntos for select using (alumno_id = (select auth.uid()));   -- el ranking va por función (0503)
create policy "mis avisos"   on public.notificaciones for select using (alumno_id = (select auth.uid()));
create policy "marcar leída" on public.notificaciones for update using (alumno_id = (select auth.uid())) with check (alumno_id = (select auth.uid()));
-- entregables_prerevision (escribir), puntos, modulos_avisados: solo el servidor y los triggers

-- Columnas (RLS filtra filas, no columnas): el alumno solo escribe lo suyo del envío; el revisor, estado y feedback
-- (revisado_por y revisado_en los pone el trigger); en notificaciones, solo «leída».
revoke all on public.entregables, public.entregables_prerevision, public.puntos, public.notificaciones, public.modulos_avisados from anon;
revoke insert, update, delete on public.entregables from authenticated;
grant insert (alumno_id, clase_id, texto, enlace) on public.entregables to authenticated;
grant update (estado, feedback) on public.entregables to authenticated;
revoke insert, update, delete on public.entregables_prerevision, public.puntos, public.modulos_avisados from authenticated;
revoke insert, update, delete on public.notificaciones from authenticated;
grant update (leida) on public.notificaciones to authenticated;

-- Ajustes (los mismos valores de seed.sql; si ya están, no se tocan)
insert into public.ajustes (clave, valor) values
  ('puntos', '{"clase":10,"modulo":50,"entregable_enviado":20,"entregable_aprobado":30,"directo":20,"comentario":5}'::jsonb),
  ('niveles', '[{"nivel":"aprendiz","m":"Aprendiz","f":"Aprendiz","puntos":300},{"nivel":"explorador","m":"Explorador","f":"Exploradora","puntos":600},{"nivel":"mago","m":"Mago","f":"Maga","puntos":1000},{"nivel":"maestro","m":"Maestro","f":"Maestra","puntos":1800,"entregables_completo":5,"dias_club":60},{"nivel":"gran_maestro","m":"Gran Maestro","f":"Gran Maestra","puntos":2500,"entregables_completo":10,"dias_club":120}]'::jsonb),
  ('ia_modelo_prerevision', '"claude-sonnet-5-5"'::jsonb)
on conflict (clave) do nothing;

-- Entrega 0 (plan §9): tablas de IA con su RLS, sin lógica (plan técnico §3.2 y §3.5).
-- La lógica llega después: Generar con IA en A1, Maestro y respuestas guardadas en A3 (Fase 6).

-- Lo que gasta cada día cada alumno en Maestro (lo cuenta consumir_mensaje_maestro() en la Fase 6)
create table public.uso_maestro (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  dia date,
  mensajes int not null default 0,
  primary key (alumno_id, dia)
);

-- array_to_string() no es immutable y Postgres no deja usarla en una columna generada: se envuelve (como unaccent_inmutable)
create function public.texto_busqueda(p_pregunta text, p_variantes text[]) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(public.unaccent_inmutable(p_pregunta || ' ' || array_to_string(p_variantes, ' ')))
$$;

-- Respuestas que Maestro da sin llamar a la IA (el panel y la búsqueda, en la Fase 6)
create table public.respuestas_guardadas (
  id uuid primary key default gen_random_uuid(),
  pregunta text not null,
  variantes text[] not null default '{}',
  respuesta text not null,
  clase_id uuid references public.clases(id) on delete cascade,
  modulo_id uuid references public.modulos(id) on delete cascade,
  origen text not null check (origen in ('equipo','ia_clase','preguntas_reales')),
  estado public.estado_publica not null default 'borrador',
  usos int not null default 0,
  util_si int not null default 0,
  util_no int not null default 0,
  actualizada_por uuid references public.perfiles(id),
  busqueda text generated always as (public.texto_busqueda(pregunta, variantes)) stored
);
create index on public.respuestas_guardadas using gin (busqueda extensions.gin_trgm_ops);

create table public.preguntas_maestro (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  pregunta text not null,
  fuente text not null check (fuente in ('texto','ia')),
  respuesta_guardada_id uuid references public.respuestas_guardadas(id),
  parecido real,
  tokens_in int,
  tokens_out int,
  coste numeric(10,5),
  util boolean,
  fecha timestamptz not null default now()
);
create index on public.preguntas_maestro (alumno_id, fecha desc);

-- Cada llamada a Claude (o al simulador, con modelo 'simulador' y coste 0): de aquí sale el gasto del panel
create table public.generaciones_ia (
  id bigint generated always as identity primary key,
  herramienta text not null check (herramienta in ('generar','maestro','simulador_personaje','simulador_ayuda','simulador_evaluacion','prerevision')),
  alumno_id uuid references public.perfiles(id),
  clase_id uuid references public.clases(id),
  modelo text not null,
  tokens_in int not null,
  tokens_out int not null,
  tokens_cache_lectura int not null default 0,
  tokens_cache_escritura int not null default 0,
  coste numeric(10,5) not null,
  por uuid references public.perfiles(id),
  fecha timestamptz not null default now()
);
create index on public.generaciones_ia (fecha);

-- RLS: sin política = sin acceso. Escribe el servidor (clave secreta), salvo respuestas_guardadas (editor y admin).
alter table public.uso_maestro          enable row level security;
alter table public.respuestas_guardadas enable row level security;
alter table public.preguntas_maestro    enable row level security;
alter table public.generaciones_ia      enable row level security;

create policy "editor y admin escriben" on public.respuestas_guardadas for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "mis preguntas" on public.preguntas_maestro for select using (alumno_id = (select auth.uid()));
create policy "admin lee"     on public.preguntas_maestro for select using (public.es_admin());
create policy "admin lee"     on public.generaciones_ia   for select using (public.es_admin());
-- uso_maestro: sin políticas (solo servidor / RPC)

-- Modelo de «Generar con IA» (decidido el 30 oct; se cambia desde ajustes)
insert into public.ajustes (clave, valor) values ('ia_modelo_generar', '"claude-sonnet-5-5"'::jsonb) on conflict (clave) do nothing;

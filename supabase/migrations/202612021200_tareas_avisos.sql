-- Contrato C7 (oleada 3, mejoras 15 y 8; Cristian 2 dic: «ve directo sin maquetas»).
-- tareas: las que pone el equipo a mano (alumno_id null = para todos). tareas_estado: lo que marca el alumno (solo
-- 'hecha') y lo que decide el equipo (aprobada, devuelta, borrada). avisos_vistos: cada popup sale una sola vez.
create table public.tareas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 2 and 120),
  detalle text not null default '' check (char_length(detalle) <= 2000),
  enlace text check (enlace is null or (char_length(enlace) <= 500 and (enlace ~ '^https://' or enlace ~ '^/'))),
  alumno_id uuid references public.perfiles(id) on delete cascade,
  creada_por uuid references public.perfiles(id) on delete set null,
  fecha timestamptz not null default now()
);
create index on public.tareas (alumno_id, fecha desc);
alter table public.tareas enable row level security;
create policy "ver mis tareas" on public.tareas for select using (alumno_id is null or alumno_id = (select auth.uid()) or public.es_equipo());
create policy "equipo escribe tareas" on public.tareas for all using (public.es_equipo()) with check (public.es_equipo());
revoke all on public.tareas from anon;

create table public.tareas_estado (
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  origen text not null check (origen in ('clase','manual')),
  referencia uuid not null,
  estado text not null check (estado in ('hecha','aprobada','devuelta','borrada')),
  fecha timestamptz not null default now(),
  revisado_por uuid references public.perfiles(id) on delete set null,
  primary key (alumno_id, origen, referencia)
);
create index on public.tareas_estado (estado, fecha desc);
alter table public.tareas_estado enable row level security;
-- ¿Es una tarea que este alumno tiene delante? La «Tu tarea» de una clase que ve, o una manual suya o para todos
create function public.mi_tarea(p_origen text, p_ref uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select case p_origen
    when 'clase' then public.veo_clase(p_ref)
    when 'manual' then exists (select 1 from public.tareas t where t.id = p_ref and (t.alumno_id is null or t.alumno_id = (select auth.uid())))
    else false end $$;
revoke execute on function public.mi_tarea(text, uuid) from public, anon;
grant execute on function public.mi_tarea(text, uuid) to authenticated;
create policy "ver mis estados" on public.tareas_estado for select using (alumno_id = (select auth.uid()) or public.es_equipo());
-- El alumno solo escribe 'hecha' (marcar, o volver a marcar una devuelta) y desmarca lo que no está aprobado
create policy "alumno marca" on public.tareas_estado for insert with check (
  alumno_id = (select auth.uid()) and estado = 'hecha' and revisado_por is null and public.tengo_acceso() and public.mi_tarea(origen, referencia));
create policy "alumno vuelve a marcar" on public.tareas_estado for update using (alumno_id = (select auth.uid()) and estado in ('hecha','devuelta'))
  with check (alumno_id = (select auth.uid()) and estado = 'hecha' and revisado_por is null and public.tengo_acceso());
create policy "alumno desmarca" on public.tareas_estado for delete using (alumno_id = (select auth.uid()) and estado in ('hecha','devuelta'));
create policy "equipo revisa" on public.tareas_estado for all using (public.es_equipo()) with check (public.es_equipo());
revoke all on public.tareas_estado from anon;

create table public.avisos_vistos (
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('directo','sigue','test','semanal')),
  clave text not null check (char_length(clave) between 1 and 60),
  visto_en timestamptz not null default now(),
  primary key (alumno_id, tipo, clave)
);
alter table public.avisos_vistos enable row level security;
create policy "mis avisos vistos" on public.avisos_vistos for select using (alumno_id = (select auth.uid()));
create policy "marco mis avisos" on public.avisos_vistos for insert with check (alumno_id = (select auth.uid()));
revoke all on public.avisos_vistos from anon;

-- Interruptor del popup del directo (mejora 8): APAGADO hasta que Cristian lo encienda en el engranaje del Calendario
insert into public.ajustes (clave, valor) values ('avisos', '{"directo": false}') on conflict (clave) do nothing;

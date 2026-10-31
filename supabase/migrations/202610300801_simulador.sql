-- Fase 6B: Simulador de ventas (plan §7.18 y §8.6d; técnico §3.2, §3.5 y §8.7). Solo programa completo, 5 llamadas al día
-- (ajustes.simulador_llamadas_dia, ya existe), contadas en «el día» del alumno (su zona). Solo añade.
-- Los 4 escenarios de system entran con su nombre, negocio y ciudad (maqueta), sin textos y «pendiente de revisión»: sus
-- textos se copian de system en la Fase C (no están en el repo). Claude (personaje, ayuda y evaluación), también Fase C.

create table public.uso_simulador (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  dia date,
  llamadas int not null default 0,
  primary key (alumno_id, dia)
);

create table public.simulador_escenarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  negocio text not null check (char_length(negocio) between 2 and 120),
  ciudad text check (char_length(ciudad) <= 80),
  dificultad text not null check (dificultad in ('facil','media','dificil')),
  textos jsonb not null default '{}',     -- {personaje, contexto, dolor, objeciones[], saludo}: lo que Claude interpreta
  revisado boolean not null default false,
  activo boolean not null default true,
  orden int not null default 0,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger simulador_escenarios_actualizado before update on public.simulador_escenarios for each row execute function public.poner_actualizado_en();

create table public.simulador_llamadas (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  escenario_id uuid not null references public.simulador_escenarios(id),
  objetivo text not null check (objetivo in ('diagnostico','cierre')),
  transcripcion jsonb not null default '[]',    -- [{rol: "alumno"|"cliente", texto}]
  evaluacion jsonb,                             -- {puntuacion, bien[], mejorar[], frases_utiles[]} (en español)
  terminada boolean not null default false,
  fecha timestamptz not null default now()
);
create index on public.simulador_llamadas (alumno_id, fecha desc);

alter table public.uso_simulador enable row level security;
alter table public.simulador_escenarios enable row level security;
alter table public.simulador_llamadas enable row level security;
-- Escenarios: el completo lee los activos; el equipo, todos; escribe el admin (plan §6 y §8.6d)
create policy "escenarios activos" on public.simulador_escenarios for select using (public.es_equipo() or (activo and public.tiene_extra('simulador')));
create policy "admin escribe escenarios" on public.simulador_escenarios for all using (public.es_admin()) with check (public.es_admin());
-- Llamadas: cada alumno las suyas; el equipo, todas. Las escribe /api/simulador con la clave del servidor
create policy "mis llamadas" on public.simulador_llamadas for select using (alumno_id = (select auth.uid()) or public.es_equipo());
-- uso_simulador: sin políticas (solo por consumir_llamada_simulador())
revoke all on public.uso_simulador, public.simulador_escenarios, public.simulador_llamadas from anon;
revoke insert, update, delete on public.simulador_llamadas, public.uso_simulador from authenticated;

-- Cuenta y descuenta en una sola sentencia (técnico §3.6): dos llamadas a la vez no se saltan el límite. Devuelve las
-- que le quedan hoy o -1 si ya llegó al límite
create function public.consumir_llamada_simulador() returns int
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_limite int; v_usadas int;
begin
  if v_uid is null or not public.tiene_extra('simulador') then raise exception 'sin acceso' using errcode = '42501'; end if;
  select coalesce((valor #>> '{}')::int, 5) into v_limite from public.ajustes where clave = 'simulador_llamadas_dia';
  v_limite := coalesce(v_limite, 5);
  insert into public.uso_simulador as u (alumno_id, dia, llamadas) values (v_uid, public.hoy_de(v_uid), 1)
    on conflict (alumno_id, dia) do update set llamadas = u.llamadas + 1 where u.llamadas < v_limite
    returning llamadas into v_usadas;
  return case when v_usadas is null then -1 else v_limite - v_usadas end;
end $$;
revoke execute on function public.consumir_llamada_simulador() from public, anon;
grant execute on function public.consumir_llamada_simulador() to authenticated;

-- Las que le quedan hoy, sin gastar ninguna (para «Te quedan 3 de 5 llamadas hoy»)
create function public.llamadas_restantes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'limite', coalesce((select (valor #>> '{}')::int from public.ajustes where clave = 'simulador_llamadas_dia'), 5),
    'usadas', coalesce((select llamadas from public.uso_simulador where alumno_id = (select auth.uid()) and dia = public.hoy_de((select auth.uid()))), 0))
  where public.tiene_extra('simulador')
$$;
revoke execute on function public.llamadas_restantes() from public, anon;
grant execute on function public.llamadas_restantes() to authenticated;

insert into public.simulador_escenarios (nombre, negocio, ciudad, dificultad, orden) values
  ('Clínica dental', 'Clínica dental', 'Miami', 'facil', 1),
  ('Inmobiliaria', 'Agencia inmobiliaria', 'Houston', 'media', 2),
  ('Skincare online', 'Tienda de skincare en internet', 'Tienda en internet', 'media', 3),
  ('Agencia de marketing', 'Agencia de marketing', 'EE. UU.', 'dificil', 4);

insert into public.ajustes (clave, valor) values ('ia_modelo_simulador', '"claude-sonnet-5-5"'::jsonb) on conflict (clave) do nothing;

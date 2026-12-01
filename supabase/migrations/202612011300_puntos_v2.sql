-- Puntos v2 (contrato C2, oleada 0; SPEC 10, 16 y 17; Cristian, 30 nov). Solo añade: motivos nuevos de puntos, estrellas,
-- canjes, el saldo para canjear y las estrellas en el ranking. Los puntos ganados no cambian: nivel, ranking y
-- certificados siguen leyendo public.puntos como hasta ahora. Las escrituras las harán funciones de la oleada 4.

-- Carreras (17): cada partida superada suma con referencia = id de la partida · Bolsa (10): cada fase aprobada
alter type public.motivo_puntos add value if not exists 'carrera';
alter type public.motivo_puntos add value if not exists 'bolsa_fase';

-- ⭐ Una por oferta de la bolsa terminada o por canje aprobado. Nada da dos veces la misma
create table public.estrellas (
  id bigint generated always as identity primary key,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  motivo text not null check (motivo in ('bolsa', 'canje')),
  referencia uuid not null,                 -- la oferta o el canje
  fecha timestamptz not null default now(),
  unique (alumno_id, motivo, referencia)
);
create index on public.estrellas (alumno_id);
alter table public.estrellas enable row level security;
create policy "mis estrellas" on public.estrellas for select using (alumno_id = (select auth.uid()) or public.es_equipo());
revoke all on public.estrellas from anon;
revoke insert, update, delete on public.estrellas from authenticated;

-- Canjes (16): quedan pendientes hasta que el equipo los aprueba; un rechazado devuelve el saldo solo (mi_saldo no lo cuenta)
create table public.canjes (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  premio text not null check (premio in ('vip_1500', 'pro_club_2000', 'max_3000', 'max_presencial_5000')),
  opcion text check (opcion in ('claude_pro', 'club')),            -- solo en pro_club_2000
  puntos int not null check (puntos > 0),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'rechazado')),
  revisado_por uuid references public.perfiles(id),
  revisado_en timestamptz,
  fecha timestamptz not null default now()
);
create index on public.canjes (alumno_id);
create index on public.canjes (estado, fecha);
alter table public.canjes enable row level security;
create policy "mis canjes" on public.canjes for select using (alumno_id = (select auth.uid()) or public.es_equipo());
revoke all on public.canjes from anon;
revoke insert, update, delete on public.canjes from authenticated;

-- Saldo para canjear = puntos ganados − canjes no rechazados (D12). Sin sesión, null
create function public.mi_saldo() returns int
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(puntos) from public.puntos where alumno_id = (select auth.uid())), 0)
        - coalesce((select sum(puntos) from public.canjes where alumno_id = (select auth.uid()) and estado <> 'rechazado'), 0))::int
  where (select auth.uid()) is not null
$$;
revoke execute on function public.mi_saldo() from public, anon;
grant execute on function public.mi_saldo() to authenticated;

-- El ranking devuelve además las estrellas de cada fila (10 y 16). Cambia lo que devuelve, así que se borra y se vuelve
-- a crear: mismo cuerpo que 202610301203 (fotos solo de la carpeta del propio alumno) y mismos permisos
drop function public.ranking(text);
create function public.ranking(p_periodo text)
returns table (puesto int, nombre text, foto_url text, nivel text, nivel_nombre text, puntos int, soy_yo boolean, estrellas int)
language plpgsql stable security definer set search_path = '' as $$
declare v_desde timestamptz;
begin
  if p_periodo not in ('7d','30d','siempre') then raise exception 'periodo_no_valido' using errcode = '22023'; end if;
  v_desde := case p_periodo when '7d' then now() - interval '7 days' when '30d' then now() - interval '30 days' else '-infinity'::timestamptz end;
  return query
  with totales as (
    select a.id as alumno_id, coalesce(sum(pt.puntos), 0)::int as puntos
    from public.ranking_alumnos() a
    left join public.puntos pt on pt.alumno_id = a.id and pt.fecha >= v_desde
    group by a.id
  ), puestos as (
    select t.alumno_id, t.puntos, (rank() over (order by t.puntos desc))::int as puesto,
           row_number() over (order by t.puntos desc, t.alumno_id) as fila
    from totales t where t.puntos > 0 or t.alumno_id = (select auth.uid())
  )
  select x.puesto, public.nombre_corto(p.nombre),
         case when p.foto_url like p.id::text || '/%' then p.foto_url end, n->>'nivel', n->>'nombre', x.puntos, p.id = (select auth.uid()),
         (select count(*)::int from public.estrellas e where e.alumno_id = p.id)
  from puestos x join public.perfiles p on p.id = x.alumno_id
  cross join lateral (select public.nivel_alumno(p.id) as n) nv
  where x.fila <= 100 or p.id = (select auth.uid())
  order by x.puesto, x.fila;
end $$;
revoke execute on function public.ranking(text) from public, anon;
grant execute on function public.ranking(text) to authenticated;

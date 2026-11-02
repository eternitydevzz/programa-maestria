-- Comunidad real (Jose, 3 nov): publicaciones, comentarios y «me gusta» de verdad. Hasta hoy el muro era de demo (lib/demo)
-- y no se podía comentar. Entra quien tiene la sección Comunidad abierta (ajustes.secciones, como directos o sistemas) y el
-- equipo. El nombre y la foto del autor los pone la base de datos (el alumno no lee perfiles ajenos y no puede firmar por
-- otro); solo el equipo firma como «Equipo Maestria», fija publicaciones y publica Anuncios. Límite anti-spam por hora.

create type public.categoria_comunidad as enum ('Anuncios', 'Entregables', 'Preguntas', 'Victorias', 'General');

create table public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.perfiles(id) on delete cascade,
  autor_nombre text not null,
  autor_foto text,
  como_equipo boolean not null default false,
  categoria public.categoria_comunidad not null default 'General',
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  texto text not null default '' check (char_length(texto) <= 5000),
  fijada boolean not null default false,
  creada_en timestamptz not null default now()
);
create index on public.publicaciones (fijada desc, creada_en desc);

create table public.comentarios (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid not null references public.publicaciones(id) on delete cascade,
  autor_id uuid not null references public.perfiles(id) on delete cascade,
  autor_nombre text not null,
  autor_foto text,
  como_equipo boolean not null default false,
  texto text not null check (char_length(btrim(texto)) between 1 and 2000),
  creada_en timestamptz not null default now()
);
create index on public.comentarios (publicacion_id, creada_en);

create table public.me_gusta (
  publicacion_id uuid not null references public.publicaciones(id) on delete cascade,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  creada_en timestamptz not null default now(),
  primary key (publicacion_id, alumno_id)
);

-- La puerta de la comunidad en la base de datos: la misma que el menú (seccion_abierta), como directos o sistemas
create or replace function public.tiene_extra(p_extra text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.tiene_acceso((select auth.uid()))
     and exists (
       select 1 from public.perfiles p where p.id = (select auth.uid())
         and case p_extra
               when 'entregables' then p.plan::text = 'completo'
               when 'directos' then public.seccion_abierta('calendario', p.plan::text)
               when 'sistemas' then public.seccion_abierta('sistemas', p.plan::text)
               when 'simulador' then public.seccion_abierta('simulador', p.plan::text)
               when 'comunidad' then public.seccion_abierta('comunidad', p.plan::text)
               else false
             end)
$$;

create function public.en_comunidad() returns boolean language sql stable security definer set search_path = '' as $$
  select public.es_equipo() or public.tiene_extra('comunidad') $$;

-- Al publicar o comentar: el autor es quien está conectado, con su nombre y su foto. «Equipo Maestria», fijar y Anuncios
-- solo para el equipo. Como mucho 10 publicaciones y 60 comentarios por hora y persona (el equipo no tiene límite).
create function public.firmar_comunidad() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_equipo boolean := public.es_equipo();
  v_nombre text;
  v_foto text;
  v_ultima_hora int;
begin
  select nombre, foto_url into v_nombre, v_foto from public.perfiles where id = (select auth.uid());
  if v_nombre is null then raise exception 'sin_perfil' using errcode = '42501'; end if;
  new.autor_id := (select auth.uid());
  new.creada_en := now();
  new.como_equipo := v_equipo and coalesce(new.como_equipo, false);
  new.autor_nombre := case when new.como_equipo then 'Equipo Maestria' else v_nombre end;
  new.autor_foto := case when new.como_equipo then null else v_foto end;
  if tg_table_name = 'publicaciones' then
    if not v_equipo then
      new.fijada := false;
      if new.categoria = 'Anuncios' then raise exception 'solo_equipo' using errcode = '42501'; end if;
      select count(*) into v_ultima_hora from public.publicaciones where autor_id = new.autor_id and creada_en > now() - interval '1 hour';
      if v_ultima_hora >= 10 then raise exception 'demasiadas' using errcode = 'P0001'; end if;
    end if;
  elsif not v_equipo then
    select count(*) into v_ultima_hora from public.comentarios where autor_id = new.autor_id and creada_en > now() - interval '1 hour';
    if v_ultima_hora >= 60 then raise exception 'demasiadas' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
create trigger publicaciones_firmar before insert on public.publicaciones for each row execute function public.firmar_comunidad();
create trigger comentarios_firmar before insert on public.comentarios for each row execute function public.firmar_comunidad();

alter table public.publicaciones enable row level security;
alter table public.comentarios   enable row level security;
alter table public.me_gusta      enable row level security;

create policy "comunidad lee"      on public.publicaciones for select using (public.en_comunidad());
create policy "comunidad publica"  on public.publicaciones for insert with check (public.en_comunidad() and autor_id = (select auth.uid()));
create policy "equipo fija"        on public.publicaciones for update using (public.es_equipo()) with check (public.es_equipo());
create policy "borra la suya o el equipo" on public.publicaciones for delete using (autor_id = (select auth.uid()) or public.es_equipo());

create policy "comunidad lee"      on public.comentarios for select using (public.en_comunidad());
create policy "comunidad comenta"  on public.comentarios for insert with check (
  public.en_comunidad() and autor_id = (select auth.uid())
  and exists (select 1 from public.publicaciones p where p.id = publicacion_id));
create policy "borra el suyo o el equipo" on public.comentarios for delete using (autor_id = (select auth.uid()) or public.es_equipo());

create policy "comunidad lee"      on public.me_gusta for select using (public.en_comunidad());
create policy "mi me gusta"        on public.me_gusta for insert with check (public.en_comunidad() and alumno_id = (select auth.uid()));
create policy "quito mi me gusta"  on public.me_gusta for delete using (alumno_id = (select auth.uid()));

-- Solo las columnas que escribe cada uno: el resto lo pone el trigger (autor, nombre, foto, fecha)
revoke all on public.publicaciones, public.comentarios, public.me_gusta from anon;
revoke insert, update, delete on public.publicaciones, public.comentarios, public.me_gusta from authenticated;
grant insert (categoria, titulo, texto, como_equipo) on public.publicaciones to authenticated;
grant update (fijada) on public.publicaciones to authenticated;
grant delete on public.publicaciones to authenticated;
grant insert (publicacion_id, texto, como_equipo) on public.comentarios to authenticated;
grant delete on public.comentarios to authenticated;
grant insert (publicacion_id, alumno_id), delete on public.me_gusta to authenticated;
revoke execute on function public.firmar_comunidad() from public, anon, authenticated;

-- Cabecera de la comunidad con datos reales: cuántos miembros hay (alumnos con acceso, del mismo «mundo» que quien mira,
-- como el ranking) y cuántos entraron en las últimas 24 horas. Solo números: ni nombres, ni ids, ni emails.
create function public.resumen_comunidad() returns table (miembros int, activos_hoy int)
language sql stable security definer set search_path = '' as $$
  select count(*)::int, count(*) filter (where p.ultimo_acceso > now() - interval '24 hours')::int
  from public.ranking_alumnos() a join public.perfiles p on p.id = a.id
  where public.en_comunidad()
$$;
revoke execute on function public.resumen_comunidad() from public, anon;
grant execute on function public.resumen_comunidad() to authenticated;

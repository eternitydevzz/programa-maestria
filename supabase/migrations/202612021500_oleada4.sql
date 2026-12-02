-- Oleada 4 (Cristian, 2 dic: «sin maquetas»): contratos C9 (bolsa de trabajo y canjes) y C10 (buzón y mentores).
-- Los puntos y las estrellas solo los escriben las funciones de aquí (security definer), nunca el navegador.

-- El acceso a las secciones nuevas, como el resto: con acceso y la sección abierta para su plan (engranaje)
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
               when 'bolsa' then public.seccion_abierta('bolsa', p.plan::text)
               when 'canjear' then public.seccion_abierta('canjear', p.plan::text)
               when 'buzon' then public.seccion_abierta('buzon', p.plan::text)
               when 'mentor' then public.seccion_abierta('mentor', p.plan::text)
               else false
             end)
$$;

-- ============ C9 · Bolsa de trabajo (mejora 10) ============
create table public.bolsa_ofertas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 2 and 120),
  subtitulo text not null default '' check (char_length(subtitulo) <= 200),
  info text not null default '' check (char_length(info) <= 4000),
  activa boolean not null default true,
  fecha timestamptz not null default now()
);
create table public.bolsa_fases (
  id uuid primary key default gen_random_uuid(),
  oferta_id uuid not null references public.bolsa_ofertas(id) on delete cascade,
  orden int not null check (orden between 1 and 20),
  nombre text not null check (char_length(nombre) between 2 and 80),
  puntos int not null check (puntos > 0),
  unique (oferta_id, orden)
);
create table public.bolsa_postulaciones (
  id uuid primary key default gen_random_uuid(),
  oferta_id uuid not null references public.bolsa_ofertas(id) on delete cascade,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  mensaje text not null check (char_length(mensaje) between 10 and 2000),
  portafolio text not null check (char_length(portafolio) <= 500 and portafolio ~ '^https://'),
  fecha timestamptz not null default now(),
  unique (oferta_id, alumno_id)
);
create table public.bolsa_fases_alumno (
  postulacion_id uuid not null references public.bolsa_postulaciones(id) on delete cascade,
  fase_id uuid not null references public.bolsa_fases(id) on delete cascade,
  estado text not null check (estado in ('hecha','aprobada','devuelta')),
  fecha timestamptz not null default now(),
  revisado_por uuid references public.perfiles(id) on delete set null,
  primary key (postulacion_id, fase_id)
);
alter table public.bolsa_ofertas enable row level security;
alter table public.bolsa_fases enable row level security;
alter table public.bolsa_postulaciones enable row level security;
alter table public.bolsa_fases_alumno enable row level security;
revoke all on public.bolsa_ofertas, public.bolsa_fases, public.bolsa_postulaciones, public.bolsa_fases_alumno from anon;
-- Ofertas y fases: las ven los alumnos con la sección abierta y el equipo; solo se escriben con guardar_oferta()
create policy "ver ofertas" on public.bolsa_ofertas for select using (public.es_equipo() or (activa and public.tiene_extra('bolsa')));
create policy "ver fases" on public.bolsa_fases for select using (public.es_equipo() or public.tiene_extra('bolsa'));
revoke insert, update, delete on public.bolsa_ofertas, public.bolsa_fases from authenticated;
create policy "mis postulaciones" on public.bolsa_postulaciones for select using (alumno_id = (select auth.uid()) or public.es_equipo());
create policy "postularme" on public.bolsa_postulaciones for insert with check (
  alumno_id = (select auth.uid()) and public.tiene_extra('bolsa')
  and exists (select 1 from public.bolsa_ofertas o where o.id = oferta_id and o.activa));
revoke update, delete on public.bolsa_postulaciones from authenticated;
-- Fases: el alumno marca 'hecha' (o vuelve a marcar una devuelta) en su postulación; aprobar o devolver, revisar_fase()
create function public.mi_postulacion_fase(p_post uuid, p_fase uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bolsa_postulaciones p join public.bolsa_fases f on f.oferta_id = p.oferta_id
                 where p.id = p_post and f.id = p_fase and p.alumno_id = (select auth.uid())) $$;
revoke execute on function public.mi_postulacion_fase(uuid, uuid) from public, anon;
grant execute on function public.mi_postulacion_fase(uuid, uuid) to authenticated;
create policy "ver fases de postulación" on public.bolsa_fases_alumno for select using (
  public.es_equipo() or exists (select 1 from public.bolsa_postulaciones p where p.id = postulacion_id and p.alumno_id = (select auth.uid())));
create policy "marcar fase" on public.bolsa_fases_alumno for insert with check (
  estado = 'hecha' and revisado_por is null and public.tiene_extra('bolsa') and public.mi_postulacion_fase(postulacion_id, fase_id));
create policy "volver a marcar fase" on public.bolsa_fases_alumno for update
  using (estado = 'devuelta' and public.mi_postulacion_fase(postulacion_id, fase_id))
  with check (estado = 'hecha' and revisado_por is null and public.tiene_extra('bolsa'));
revoke delete on public.bolsa_fases_alumno from authenticated;

-- Crear o editar una oferta (admin y revisor). p = {id?, titulo, subtitulo, info, activa, fases: [{nombre, puntos}]}.
-- Las fases tienen que sumar 800 (Cristian, 30 nov). Con postulaciones, las fases ya no se cambian (se perdería lo hecho).
create function public.guardar_oferta(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_suma int; v_n int; f jsonb; i int := 0;
begin
  if coalesce(public.mi_rol() in ('admin','revisor'), false) is not true then raise exception 'sin_permiso' using errcode = '42501'; end if;
  select coalesce(sum((x ->> 'puntos')::int), 0), count(*) into v_suma, v_n from jsonb_array_elements(coalesce(p -> 'fases', '[]')) x;
  if v_n = 0 or v_suma <> 800 then raise exception 'fases_no_suman_800' using errcode = '22023'; end if;
  if v_id is null then
    insert into public.bolsa_ofertas (titulo, subtitulo, info, activa)
    values (p ->> 'titulo', coalesce(p ->> 'subtitulo', ''), coalesce(p ->> 'info', ''), coalesce((p ->> 'activa')::boolean, true)) returning id into v_id;
  else
    update public.bolsa_ofertas set titulo = p ->> 'titulo', subtitulo = coalesce(p ->> 'subtitulo', ''), info = coalesce(p ->> 'info', ''),
      activa = coalesce((p ->> 'activa')::boolean, true) where id = v_id;
    if not found then raise exception 'no_existe' using errcode = '22023'; end if;
    if exists (select 1 from public.bolsa_postulaciones where oferta_id = v_id) then
      if (select jsonb_agg(jsonb_build_object('nombre', nombre, 'puntos', puntos) order by orden) from public.bolsa_fases where oferta_id = v_id)
         is distinct from (select jsonb_agg(jsonb_build_object('nombre', x ->> 'nombre', 'puntos', (x ->> 'puntos')::int)) from jsonb_array_elements(p -> 'fases') x) then
        raise exception 'fases_con_postulaciones' using errcode = '22023';
      end if;
      return v_id;
    end if;
    delete from public.bolsa_fases where oferta_id = v_id;
  end if;
  for f in select * from jsonb_array_elements(p -> 'fases') loop
    i := i + 1;
    insert into public.bolsa_fases (oferta_id, orden, nombre, puntos) values (v_id, i, f ->> 'nombre', (f ->> 'puntos')::int);
  end loop;
  return v_id;
end $$;
revoke execute on function public.guardar_oferta(jsonb) from public, anon;
grant execute on function public.guardar_oferta(jsonb) to authenticated;

-- Aprobar o devolver una fase marcada (admin y revisor). Al aprobar: sus puntos (bolsa_fase, una sola vez por fase y
-- alumno); si con ella están todas aprobadas, ⭐ (bolsa, una por oferta). Avisa al alumno.
create function public.revisar_fase(p_postulacion uuid, p_fase uuid, p_aprobar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_post public.bolsa_postulaciones; v_fase public.bolsa_fases; v_oferta text;
begin
  if coalesce(public.mi_rol() in ('admin','revisor'), false) is not true then raise exception 'sin_permiso' using errcode = '42501'; end if;
  select * into v_post from public.bolsa_postulaciones where id = p_postulacion;
  select * into v_fase from public.bolsa_fases where id = p_fase and oferta_id = v_post.oferta_id;
  if v_post.id is null or v_fase.id is null then raise exception 'no_existe' using errcode = '22023'; end if;
  update public.bolsa_fases_alumno set estado = case when p_aprobar then 'aprobada' else 'devuelta' end, revisado_por = (select auth.uid()), fecha = now()
  where postulacion_id = p_postulacion and fase_id = p_fase and estado = 'hecha';
  if not found then raise exception 'no_marcada' using errcode = '22023'; end if;
  select titulo into v_oferta from public.bolsa_ofertas where id = v_post.oferta_id;
  if p_aprobar then
    insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_post.alumno_id, 'bolsa_fase', p_fase, v_fase.puntos)
    on conflict (alumno_id, motivo, referencia) do nothing;
    if not exists (select 1 from public.bolsa_fases f where f.oferta_id = v_post.oferta_id
                   and not exists (select 1 from public.bolsa_fases_alumno a where a.postulacion_id = p_postulacion and a.fase_id = f.id and a.estado = 'aprobada')) then
      insert into public.estrellas (alumno_id, motivo, referencia) values (v_post.alumno_id, 'bolsa', v_post.oferta_id) on conflict do nothing;
      insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (v_post.alumno_id, 'bolsa', '⭐ ¡Has terminado «' || v_oferta || '»! Ganas una estrella.', '/bolsa');
    else
      insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (v_post.alumno_id, 'bolsa', 'Fase «' || v_fase.nombre || '» aprobada: +' || v_fase.puntos || ' puntos.', '/bolsa');
    end if;
  else
    insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (v_post.alumno_id, 'bolsa', 'Revisa la fase «' || v_fase.nombre || '» de «' || v_oferta || '» y vuelve a marcarla.', '/bolsa');
  end if;
end $$;
revoke execute on function public.revisar_fase(uuid, uuid, boolean) from public, anon;
grant execute on function public.revisar_fase(uuid, uuid, boolean) to authenticated;

-- ============ C9 · Canjes (mejora 16) ============
-- Canjear: comprueba el saldo (mi_saldo), crea el canje pendiente y avisa a los admins. Con bloqueo por alumno: dos
-- clics a la vez no gastan el mismo saldo dos veces.
create function public.canjear(p_premio text, p_opcion text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_puntos int; v_id uuid; v_nombre text;
begin
  if v_uid is null or not public.tiene_extra('canjear') then raise exception 'sin_permiso' using errcode = '42501'; end if;
  v_puntos := case p_premio when 'vip_1500' then 1500 when 'pro_club_2000' then 2000 when 'max_3000' then 3000 when 'max_presencial_5000' then 5000 end;
  if v_puntos is null then raise exception 'premio_no_valido' using errcode = '22023'; end if;
  if (p_premio = 'pro_club_2000') <> (p_opcion is not null) or (p_opcion is not null and p_opcion not in ('claude_pro','club')) then
    raise exception 'opcion_no_valida' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('canjear:' || v_uid::text));
  if coalesce(public.mi_saldo(), 0) < v_puntos then raise exception 'saldo_insuficiente' using errcode = '22023'; end if;
  insert into public.canjes (alumno_id, premio, opcion, puntos) values (v_uid, p_premio, p_opcion, v_puntos) returning id into v_id;
  select nombre into v_nombre from public.perfiles where id = v_uid;
  insert into public.notificaciones (alumno_id, tipo, texto, enlace)
  select id, 'canje', public.nombre_corto(v_nombre) || ' ha canjeado ' || v_puntos || ' puntos. Revísalo.', '/admin/canjes'
  from public.perfiles where rol = 'admin';
  return v_id;
end $$;
revoke execute on function public.canjear(text, text) from public, anon;
grant execute on function public.canjear(text, text) to authenticated;

-- Aprobar (⭐ canje) o rechazar (el saldo vuelve solo: mi_saldo no cuenta los rechazados). Solo el admin.
create function public.revisar_canje(p_canje uuid, p_aprobar boolean) returns void language plpgsql security definer set search_path = '' as $$
declare v public.canjes;
begin
  if not public.es_admin() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  update public.canjes set estado = case when p_aprobar then 'aprobado' else 'rechazado' end, revisado_por = (select auth.uid()), revisado_en = now()
  where id = p_canje and estado = 'pendiente' returning * into v;
  if v.id is null then raise exception 'no_pendiente' using errcode = '22023'; end if;
  if p_aprobar then
    insert into public.estrellas (alumno_id, motivo, referencia) values (v.alumno_id, 'canje', v.id) on conflict do nothing;
    insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (v.alumno_id, 'canje', '⭐ Canje aprobado. El equipo te escribe para darte tu premio.', '/canjear');
  else
    insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (v.alumno_id, 'canje', 'Tu canje no se ha aprobado: los puntos vuelven a tu saldo.', '/canjear');
  end if;
end $$;
revoke execute on function public.revisar_canje(uuid, boolean) from public, anon;
grant execute on function public.revisar_canje(uuid, boolean) to authenticated;

-- ============ C10 · Buzón de mejoras (mejora 13) ============
create table public.buzon_propuestas (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 120),
  texto text not null default '' check (char_length(texto) <= 2000),
  estado text not null default 'nueva' check (estado in ('nueva','en_marcha','hecha')),
  fecha timestamptz not null default now()
);
create table public.buzon_votos (
  propuesta_id uuid not null references public.buzon_propuestas(id) on delete cascade,
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  primary key (propuesta_id, alumno_id)
);
alter table public.buzon_propuestas enable row level security;
alter table public.buzon_votos enable row level security;
revoke all on public.buzon_propuestas, public.buzon_votos from anon;
create policy "ver propuestas" on public.buzon_propuestas for select using (public.es_equipo() or public.tiene_extra('buzon'));
create policy "proponer" on public.buzon_propuestas for insert with check (alumno_id = (select auth.uid()) and estado = 'nueva' and public.tiene_extra('buzon'));
create policy "equipo cambia estado" on public.buzon_propuestas for update using (public.es_equipo()) with check (public.es_equipo());
create policy "borrar la mía o el equipo" on public.buzon_propuestas for delete using (public.es_equipo() or (alumno_id = (select auth.uid()) and estado = 'nueva'));
create policy "ver votos" on public.buzon_votos for select using (public.es_equipo() or public.tiene_extra('buzon'));
create policy "votar" on public.buzon_votos for insert with check (alumno_id = (select auth.uid()) and public.tiene_extra('buzon'));
create policy "quitar mi voto" on public.buzon_votos for delete using (alumno_id = (select auth.uid()));
-- La lista con el nombre corto de quien propone (los alumnos no leen perfiles), los votos y si yo voté
create function public.buzon_lista() returns table (id uuid, titulo text, texto text, estado text, fecha timestamptz, autor text, mia boolean, votos int, yo_voto boolean)
language sql stable security definer set search_path = '' as $$
  select b.id, b.titulo, b.texto, b.estado, b.fecha, public.nombre_corto(p.nombre), b.alumno_id = (select auth.uid()),
         (select count(*)::int from public.buzon_votos v where v.propuesta_id = b.id),
         exists (select 1 from public.buzon_votos v where v.propuesta_id = b.id and v.alumno_id = (select auth.uid()))
  from public.buzon_propuestas b join public.perfiles p on p.id = b.alumno_id
  where public.es_equipo() or public.tiene_extra('buzon')
  order by b.fecha desc limit 300 $$;
revoke execute on function public.buzon_lista() from public, anon;
grant execute on function public.buzon_lista() to authenticated;

-- ============ C10 · Contacta con tu mentor (mejora 14) ============
-- Los mentores los carga el orquestador con un script (los emails no van en este repo público)
create table public.mentores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 60),
  perfil_id uuid unique references public.perfiles(id) on delete set null,
  activo boolean not null default false,
  orden int not null default 0
);
create table public.mentor_mensajes (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  mentor_id uuid not null references public.mentores(id) on delete cascade,
  de_alumno boolean not null,
  texto text not null check (char_length(btrim(texto)) between 1 and 4000),
  leido boolean not null default false,
  fecha timestamptz not null default now()
);
create index on public.mentor_mensajes (mentor_id, alumno_id, fecha);
create index on public.mentor_mensajes (alumno_id, fecha);
alter table public.mentores enable row level security;
alter table public.mentor_mensajes enable row level security;
revoke all on public.mentores, public.mentor_mensajes from anon;
create policy "ver mentores" on public.mentores for select using (true);
revoke insert, update, delete on public.mentores from authenticated;
create function public.soy_mentor(p_mentor uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mentores m where m.id = p_mentor and m.perfil_id = (select auth.uid())) $$;
revoke execute on function public.soy_mentor(uuid) from public, anon;
grant execute on function public.soy_mentor(uuid) to authenticated;
-- El alumno ve sus chats; cada mentor, solo los suyos (nadie más del equipo)
create policy "ver mis mensajes" on public.mentor_mensajes for select using (alumno_id = (select auth.uid()) or public.soy_mentor(mentor_id));
create policy "alumno escribe" on public.mentor_mensajes for insert with check (
  de_alumno and not leido and alumno_id = (select auth.uid()) and public.tiene_extra('mentor')
  and exists (select 1 from public.mentores m where m.id = mentor_id and m.activo));
-- El mentor solo responde a quien ya le escribió (no abre chats a alumnos al azar)
create function public.chat_abierto(p_alumno uuid, p_mentor uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mentor_mensajes where alumno_id = p_alumno and mentor_id = p_mentor and de_alumno) $$;
revoke execute on function public.chat_abierto(uuid, uuid) from public, anon;
grant execute on function public.chat_abierto(uuid, uuid) to authenticated;
create policy "mentor responde" on public.mentor_mensajes for insert with check (
  not de_alumno and not leido and public.soy_mentor(mentor_id) and public.chat_abierto(alumno_id, mentor_id));
revoke update, delete on public.mentor_mensajes from authenticated;
-- Marcar como leídos los mensajes que me han escrito en un chat (solo la columna «leido», por función)
create function public.leer_chat(p_alumno uuid, p_mentor uuid) returns void language sql security definer set search_path = '' as $$
  update public.mentor_mensajes set leido = true
  where alumno_id = p_alumno and mentor_id = p_mentor and not leido
    and ((de_alumno and public.soy_mentor(p_mentor)) or (not de_alumno and p_alumno = (select auth.uid()))) $$;
revoke execute on function public.leer_chat(uuid, uuid) from public, anon;
grant execute on function public.leer_chat(uuid, uuid) to authenticated;
-- Aviso de mensaje nuevo en la campana de quien lo recibe
create function public.avisar_mensaje_mentor() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_mentor public.mentores; v_alumno text;
begin
  select * into v_mentor from public.mentores where id = new.mentor_id;
  if new.de_alumno then
    if v_mentor.perfil_id is not null then
      select nombre into v_alumno from public.perfiles where id = new.alumno_id;
      insert into public.notificaciones (alumno_id, tipo, texto, enlace)
      values (v_mentor.perfil_id, 'mentor', 'Mensaje nuevo de ' || public.nombre_corto(v_alumno) || '.', '/admin/mentor?alumno=' || new.alumno_id);
    end if;
  else
    insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (new.alumno_id, 'mentor', v_mentor.nombre || ' te ha respondido.', '/mentor?m=' || new.mentor_id);
  end if;
  return new;
end $$;
create trigger mentor_mensajes_aviso after insert on public.mentor_mensajes for each row execute function public.avisar_mensaje_mentor();

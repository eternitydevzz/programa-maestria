-- Fase 1 · Quién ve qué: funciones base (§3.4), RLS (§3.5), columnas protegidas y hook del JWT (§3.6).
-- Regla: las funciones que leen tablas protegidas son security definer, stable y con search_path vacío.

-- ¿Quién soy? (lee la tabla, no el JWT: un corte vale al momento) ---------------
create function public.mi_rol() returns public.rol_usuario
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles where id = (select auth.uid())
$$;
create function public.es_equipo() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.mi_rol() in ('editor','revisor','admin'), false) $$;
create function public.es_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.mi_rol() = 'admin', false) $$;

-- Hoy en la zona del alumno ("el día" es el suyo)
create function public.hoy_de(p_alumno uuid) returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select zona_horaria from public.perfiles where id = p_alumno), 'America/New_York'))::date
$$;

-- Semana del alumno: 1 el día del alta y los 6 siguientes, 2 la siguiente…
create function public.semana_del_alumno(p_alumno uuid) returns int language sql stable security definer set search_path = '' as $$
  select ((public.hoy_de(p_alumno) - (p.fecha_alta at time zone p.zona_horaria)::date) / 7) + 1
  from public.perfiles p where p.id = p_alumno
$$;

-- ¿Tiene acceso ahora? (activo, aviso de impago o cancela al final, y sin fecha vencida)
create function public.tiene_acceso(p_alumno uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles p where p.id = p_alumno
    and p.estado in ('activo','aviso_impago','cancela_al_final')
    and (p.acceso_hasta is null or p.acceso_hasta > now()))
$$;

-- ¿Está abierto este módulo para este alumno? (plan + drip de su plan o fecha)
create function public.modulo_abierto(p_alumno uuid, p_modulo uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.modulos m join public.perfiles p on p.id = p_alumno
    where m.id = p_modulo and m.estado = 'publicada' and not m.oculto
      and ((p.plan = 'membresia' and m.en_membresia) or (p.plan = 'completo' and m.en_completo))
      and (case when m.desbloqueo_fecha is not null then public.hoy_de(p_alumno) >= m.desbloqueo_fecha
                when p.plan = 'membresia' then public.semana_del_alumno(p_alumno) >= m.drip_membresia_semana
                else public.semana_del_alumno(p_alumno) >= m.drip_completo_semana end))
$$;

-- La regla central (§5.2 del plan principal)
create function public.clase_visible(p_alumno uuid, p_clase uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.tiene_acceso(p_alumno) and exists (
    select 1 from public.clases c join public.perfiles p on p.id = p_alumno
    where c.id = p_clase and c.estado = 'publicada'
      and public.modulo_abierto(p_alumno, c.modulo_id)
      and (not c.solo_completo or p.plan = 'completo'))
$$;

-- Para pintar el candado: {"motivo":"plan"}, {"motivo":"tiempo","abre":"AAAA-MM-DD"} o null si está abierta
create function public.motivo_candado(p_clase uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); p public.perfiles; c public.clases; m public.modulos; v_drip int; v_abre date;
begin
  select * into p from public.perfiles where id = v_uid;  if not found then return null; end if;
  select * into c from public.clases   where id = p_clase; if not found then return null; end if;
  if c.solo_completo and p.plan = 'membresia' then return jsonb_build_object('motivo','plan'); end if;
  select * into m from public.modulos where id = c.modulo_id;
  if m.desbloqueo_fecha is not null then
    v_abre := m.desbloqueo_fecha;
  else
    v_drip := case when p.plan = 'membresia' then m.drip_membresia_semana else m.drip_completo_semana end;
    v_abre := (p.fecha_alta at time zone p.zona_horaria)::date + (v_drip - 1) * 7;
  end if;
  if public.hoy_de(v_uid) < v_abre then return jsonb_build_object('motivo','tiempo','abre', v_abre); end if;
  return null;
end $$;

-- Lo mismo por módulo (para la rejilla del Classroom: cuándo se abre cada uno)
create function public.apertura_modulos() returns table (modulo_id uuid, abierto boolean, abre date)
language sql stable security definer set search_path = '' as $$
  select m.id, public.modulo_abierto((select auth.uid()), m.id),
         case when m.desbloqueo_fecha is not null then m.desbloqueo_fecha
              else (p.fecha_alta at time zone p.zona_horaria)::date
                   + ((case when p.plan = 'membresia' then m.drip_membresia_semana else m.drip_completo_semana end) - 1) * 7 end
  from public.modulos m join public.perfiles p on p.id = (select auth.uid())
  where m.estado = 'publicada' and not m.oculto
$$;

create function public.tiene_extra(p_extra text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.tiene_acceso((select auth.uid()))
     and exists (select 1 from public.perfiles where id = (select auth.uid()) and plan = 'completo')
     and p_extra in ('sistemas','directos','entregables','simulador')
$$;

-- Límites que no viven en memoria (solicitar acceso 5/min por IP, reenviar código 3/h…). Solo el servidor.
create function public.contar_intento(p_clave text, p_ventana_seg int, p_maximo int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_intentos int;
begin
  insert into public.limites as l (clave, ventana_inicio, intentos) values (p_clave, now(), 1)
  on conflict (clave) do update set
    intentos = case when l.ventana_inicio < now() - make_interval(secs => p_ventana_seg) then 1 else l.intentos + 1 end,
    ventana_inicio = case when l.ventana_inicio < now() - make_interval(secs => p_ventana_seg) then now() else l.ventana_inicio end
  returning intentos into v_intentos;
  return v_intentos <= p_maximo;   -- false = demasiados intentos
end $$;
revoke execute on function public.contar_intento(text, int, int) from public, anon, authenticated;

-- Columnas que el alumno no puede tocar en su perfil (RLS no filtra columnas) -------
create function public.proteger_perfil() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not public.es_admin() then
    if new.rol is distinct from old.rol or new.plan is distinct from old.plan or new.estado is distinct from old.estado
       or new.fecha_alta is distinct from old.fecha_alta or new.acceso_hasta is distinct from old.acceso_hasta
       or new.acceso_gratis is distinct from old.acceso_gratis or new.email is distinct from old.email
       or new.origen is distinct from old.origen
       or new.stripe_customer_id is distinct from old.stripe_customer_id or new.github_estado is distinct from old.github_estado
       or new.via_club is distinct from old.via_club or new.email_rebota is distinct from old.email_rebota
       or new.es_prueba is distinct from old.es_prueba then
      raise exception 'columna protegida' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger proteger_perfil before update on public.perfiles for each row execute function public.proteger_perfil();

-- RLS: todas las tablas con RLS; sin política = sin acceso ----------------------------
alter table public.perfiles         enable row level security;
alter table public.solicitudes      enable row level security;
alter table public.modulos          enable row level security;
alter table public.grupos           enable row level security;
alter table public.sistemas         enable row level security;
alter table public.clases           enable row level security;
alter table public.clases_contenido enable row level security;
alter table public.progreso         enable row level security;
alter table public.emails_salida    enable row level security;
alter table public.eventos_ghl      enable row level security;
alter table public.limites          enable row level security;
alter table public.ajustes          enable row level security;
alter table public.auditoria        enable row level security;

-- perfiles: cada uno el suyo; admin y revisor, todos; el editor NO lee perfiles (sin emails ni WhatsApp)
create policy "perfil propio"        on public.perfiles for select using (id = (select auth.uid()));
create policy "admin y revisor leen" on public.perfiles for select using (public.mi_rol() in ('admin','revisor'));
create policy "editar el propio"     on public.perfiles for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "admin edita"          on public.perfiles for update using (public.es_admin());
-- (inserta solo el servidor con service role)

-- contenido
create policy "ver módulos de mi plan" on public.modulos for select using (
  public.es_equipo() or (estado = 'publicada' and not oculto and public.tiene_acceso((select auth.uid()))
    and exists (select 1 from public.perfiles p where p.id = (select auth.uid())
                and ((p.plan = 'membresia' and en_membresia) or (p.plan = 'completo' and en_completo)))));
create policy "ver grupos" on public.grupos for select using (exists (select 1 from public.modulos m where m.id = modulo_id));
create policy "ver clases" on public.clases for select using (public.es_equipo() or (estado = 'publicada' and exists (select 1 from public.modulos m where m.id = modulo_id)));
create policy "contenido si visible" on public.clases_contenido for select using (public.es_equipo() or public.clase_visible((select auth.uid()), clase_id));

create policy "editor y admin escriben" on public.modulos          for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.grupos           for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.clases           for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.clases_contenido for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));
create policy "editor y admin escriben" on public.sistemas         for all using (public.mi_rol() in ('editor','admin')) with check (public.mi_rol() in ('editor','admin'));

-- Solo el completo (y el equipo) lee la tabla entera; el Club ve las tarjetas por sistemas_tarjetas()
create policy "sistemas: solo completo" on public.sistemas for select using (public.es_equipo() or (estado = 'publicada' and public.tiene_extra('sistemas')));
create function public.sistemas_tarjetas() returns table (slug text, titulo text, resumen text, nivel text, plataforma text, tiempo_instalacion text, stack text[], portada text, orden int)
language sql stable security definer set search_path = '' as $$
  select slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, portada, orden
  from public.sistemas where estado = 'publicada' and public.tiene_acceso((select auth.uid())) order by orden
$$;

-- lo de cada alumno
create policy "mi progreso" on public.progreso for all using (alumno_id = (select auth.uid()))
  with check (alumno_id = (select auth.uid()) and public.clase_visible((select auth.uid()), clase_id));
create policy "equipo lee progreso" on public.progreso for select using (public.es_equipo());

-- sistema
create policy "admin lee emails"   on public.emails_salida for select using (public.es_admin());
create policy "equipo lee ajustes" on public.ajustes for select using (public.es_equipo());
create policy "admin escribe ajustes" on public.ajustes for all using (public.es_admin()) with check (public.es_admin());
create policy "admin lee auditoría" on public.auditoria for select using (public.es_admin());
-- solicitudes, eventos_ghl y limites: sin políticas (solo el servidor con service role)

-- Hook del JWT: mete el rol para que proxy.ts decida rutas sin consultar la base de datos ----
create function public.custom_access_token_hook(event jsonb) returns jsonb language plpgsql stable as $$
declare v_rol public.rol_usuario;
begin
  select rol into v_rol from public.perfiles where id = (event ->> 'user_id')::uuid;
  return jsonb_set(event, '{claims,user_role}', to_jsonb(coalesce(v_rol::text, 'alumno')));
end $$;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook from authenticated, anon, public;
grant select on public.perfiles to supabase_auth_admin;
create policy "hook lee rol" on public.perfiles as permissive for select to supabase_auth_admin using (true);

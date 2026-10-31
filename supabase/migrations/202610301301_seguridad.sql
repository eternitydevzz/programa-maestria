-- Fase L · L3 (31 oct): seguridad y base de datos. Simulador (tope de 3 ayudas y una petición cada vez), zona horaria
-- válida, campos del perfil protegidos, alumno pausado sin cambios, tope de respuestas guardadas en Maestro, usos que no se
-- pierden y limpieza de limites y solicitudes sin verificar. Solo añade.

-- 1) Simulador -------------------------------------------------------------------------------------------------------
-- ayudas: las pedidas en la llamada (máximo 3; en la Fase C cada una gasta en Anthropic). ocupada_desde: hay un mensaje o
-- una evaluación en marcha; mientras tanto no entra otra (dos a la vez no se pisan). Si algo se queda a medias, a los
-- 3 minutos se puede volver a usar (la ruta corta a los 120 s).
alter table public.simulador_llamadas
  add column ayudas smallint not null default 0 check (ayudas between 0 and 3),
  add column ocupada_desde timestamptz;

-- Gasta 1 ayuda en una sola sentencia: devuelve las que quedan o -1 (no hay, la llamada terminó o no es suya)
create function public.gastar_ayuda_simulador(p_llamada uuid, p_alumno uuid) returns int
language sql security definer set search_path = '' as $$
  with u as (
    update public.simulador_llamadas set ayudas = ayudas + 1
    where id = p_llamada and alumno_id = p_alumno and not terminada and ayudas < 3
    returning ayudas
  )
  select coalesce((select 3 - ayudas from u), -1)
$$;
-- Si Claude falla, la ayuda se devuelve
create function public.devolver_ayuda_simulador(p_llamada uuid, p_alumno uuid) returns void
language sql security definer set search_path = '' as $$
  update public.simulador_llamadas set ayudas = ayudas - 1 where id = p_llamada and alumno_id = p_alumno and ayudas > 0
$$;
-- Ocupa la llamada para un mensaje o para terminarla: true si la consigue
create function public.ocupar_llamada_simulador(p_llamada uuid, p_alumno uuid) returns boolean
language sql security definer set search_path = '' as $$
  with u as (
    update public.simulador_llamadas set ocupada_desde = now()
    where id = p_llamada and alumno_id = p_alumno and not terminada
      and (ocupada_desde is null or ocupada_desde < now() - interval '3 minutes')
    returning 1
  )
  select exists (select 1 from u)
$$;
-- Solo /api/simulador (clave del servidor), después de comprobar que la llamada es del alumno
revoke execute on function public.gastar_ayuda_simulador(uuid, uuid), public.devolver_ayuda_simulador(uuid, uuid),
  public.ocupar_llamada_simulador(uuid, uuid) from public, anon, authenticated;

-- 2) Zona horaria: solo nombres que Postgres conoce (hoy_de() y el drip la usan con «at time zone») -------------------
-- Un CHECK no puede consultar pg_timezone_names: va en un trigger
create function public.validar_zona_horaria() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.zona_horaria) then
    raise exception 'zona horaria no válida' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger validar_zona_horaria before insert or update of zona_horaria on public.perfiles
  for each row execute function public.validar_zona_horaria();

-- 3) Campos del perfil ------------------------------------------------------------------------------------------------
-- WhatsApp en E.164 (como v.whatsapp), usuario de GitHub con sus reglas (como acciones/github.ts) y la foto solo en la
-- carpeta del propio alumno, un .webp sin subcarpetas (subirFoto pone <id>/<uuid>.webp). Los datos actuales ya cumplen
-- (31 oct). El ranking (1203) ya ignoraba las de otra carpeta: ahora tampoco se pueden guardar.
alter table public.perfiles
  add constraint perfiles_whatsapp_e164 check (whatsapp is null or whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  add constraint perfiles_github_usuario_formato check (github_usuario is null or (github_usuario ~ '^[A-Za-z0-9-]{1,39}$' and github_usuario !~ '^-|-$|--')),
  add constraint perfiles_foto_propia check (foto_url is null or foto_url ~ ('^' || id::text || '/[A-Za-z0-9_-]+\.webp$'));

-- proteger_perfil (0002) + último acceso (solo el servidor), usuario de GitHub solo con Sistemas (el completo o el
-- equipo; el Club no) y un alumno pausado no cambia nada de su perfil
create or replace function public.proteger_perfil() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not public.es_admin() then
    if new.rol is distinct from old.rol or new.plan is distinct from old.plan or new.estado is distinct from old.estado
       or new.fecha_alta is distinct from old.fecha_alta or new.acceso_hasta is distinct from old.acceso_hasta
       or new.acceso_gratis is distinct from old.acceso_gratis or new.email is distinct from old.email
       or new.origen is distinct from old.origen
       or new.stripe_customer_id is distinct from old.stripe_customer_id or new.github_estado is distinct from old.github_estado
       or new.via_club is distinct from old.via_club or new.email_rebota is distinct from old.email_rebota
       or new.es_prueba is distinct from old.es_prueba
       or new.ultimo_acceso is distinct from old.ultimo_acceso then
      raise exception 'columna protegida' using errcode = '42501';
    end if;
    if new.github_usuario is distinct from old.github_usuario and not (public.es_equipo() or public.tiene_extra('sistemas')) then
      raise exception 'columna protegida' using errcode = '42501';
    end if;
    if old.rol = 'alumno' and old.estado = 'pausado' then
      raise exception 'acceso en pausa' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- 7) Maestro ----------------------------------------------------------------------------------------------------------
-- Respuestas guardadas: no gastan usos, pero como mucho 50 al día (en «el día» del alumno) para que nadie llene
-- preguntas_maestro. true = puede; false = ya llegó.
alter table public.uso_maestro add column guardadas int not null default 0;

create function public.contar_guardada_maestro() returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_usadas int;
begin
  if v_uid is null or not public.tiene_acceso(v_uid) then raise exception 'sin_acceso' using errcode = '42501'; end if;
  insert into public.uso_maestro as u (alumno_id, dia, mensajes, guardadas) values (v_uid, public.hoy_de(v_uid), 0, 1)
    on conflict (alumno_id, dia) do update set guardadas = u.guardadas + 1 where u.guardadas < 50
    returning guardadas into v_usadas;
  return v_usadas is not null;
end $$;
revoke execute on function public.contar_guardada_maestro() from public, anon;
grant execute on function public.contar_guardada_maestro() to authenticated;

-- usos + 1 en la base: dos respuestas a la vez no pierden ninguna suma (antes se leía y se escribía desde la ruta)
create function public.sumar_uso_respuesta(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.respuestas_guardadas set usos = usos + 1 where id = p_id
$$;
revoke execute on function public.sumar_uso_respuesta(uuid) from public, anon, authenticated;

-- 5) Limpieza (cron «limpieza», diario): límites con la ventana vencida (la más larga es de 1 día) y solicitudes que
-- nadie verificó en 7 días. Devuelve cuántas filas borró de cada una.
create function public.limpiar_tablas() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_limites int; v_solicitudes int;
begin
  delete from public.limites where ventana_inicio < now() - interval '2 days';
  get diagnostics v_limites = row_count;
  delete from public.solicitudes where estado = 'sin_verificar' and creado_en < now() - interval '7 days';
  get diagnostics v_solicitudes = row_count;
  return jsonb_build_object('limites', v_limites, 'solicitudes', v_solicitudes);
end $$;
revoke execute on function public.limpiar_tablas() from public, anon, authenticated;

-- Fase 4 (B1): puntos, notificaciones y emails 11 y 12 con triggers, en la misma transacción que el hecho
-- (plan principal §5.2; técnico §3.6). Desmarcar una clase no resta ni deja volver a sumar (unique de puntos).
-- revisar_nivel() (certificados) se añade en B4: aquí sumar_puntos solo suma.

create function public.sumar_puntos(p_alumno uuid, p_motivo public.motivo_puntos, p_ref uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_puntos int;
begin
  select (valor ->> p_motivo::text)::int into v_puntos from public.ajustes where clave = 'puntos';
  insert into public.puntos (alumno_id, motivo, referencia, puntos) values (p_alumno, p_motivo, p_ref, coalesce(v_puntos, 0))
    on conflict (alumno_id, motivo, referencia) do nothing;
end $$;
revoke execute on function public.sumar_puntos(uuid, public.motivo_puntos, uuid) from public, anon, authenticated;

-- «M01 · 01 · Título» para notificaciones y emails
create function public.nombre_clase(p_clase uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.codigo || ' · ' || c.num || ' · ' || c.titulo from public.clases c join public.modulos m on m.id = c.modulo_id where c.id = p_clase
$$;
create function public.enlace_clase(p_clase uuid) returns text
language sql stable security definer set search_path = '' as $$
  select '/classroom/' || m.slug || '/' || c.num from public.clases c join public.modulos m on m.id = c.modulo_id where c.id = p_clase
$$;
revoke execute on function public.nombre_clase(uuid) from public, anon, authenticated;
revoke execute on function public.enlace_clase(uuid) from public, anon, authenticated;

-- Clase completada: +10. Si con ella termina todas las clases publicadas del módulo que entran en su plan: +50
create function public.puntos_por_progreso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_modulo uuid; v_plan public.plan_alumno;
begin
  select plan into v_plan from public.perfiles where id = new.alumno_id and rol = 'alumno';
  if not found then return null; end if;
  perform public.sumar_puntos(new.alumno_id, 'clase', new.clase_id);
  select modulo_id into v_modulo from public.clases where id = new.clase_id;
  if not exists (
    select 1 from public.clases c
    where c.modulo_id = v_modulo and c.estado = 'publicada' and (v_plan = 'completo' or not c.solo_completo)
      and not exists (select 1 from public.progreso p where p.alumno_id = new.alumno_id and p.clase_id = c.id)) then
    perform public.sumar_puntos(new.alumno_id, 'modulo', v_modulo);
  end if;
  return null;
end $$;
create trigger puntos_por_progreso after insert on public.progreso for each row execute function public.puntos_por_progreso();

-- Antes de enviar: nada tras «Aprobado» (el índice único ya impide dos esperando revisión)
create function public.entregable_antes_de_enviar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.entregables where alumno_id = new.alumno_id and clase_id = new.clase_id and estado = 'aprobado') then
    raise exception 'ya_aprobado' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.entregables where alumno_id = new.alumno_id and clase_id = new.clase_id and estado = 'enviado') then
    raise exception 'ya_pendiente' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger entregable_antes_de_enviar before insert on public.entregables for each row execute function public.entregable_antes_de_enviar();

-- Enviado: +20 (una vez por clase) y email 12 a cada revisor y admin con los avisos activados
create function public.entregable_enviado() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_alumno text; v_clase text := public.nombre_clase(new.clase_id);
begin
  perform public.sumar_puntos(new.alumno_id, 'entregable_enviado', new.clase_id);
  select nombre into v_alumno from public.perfiles where id = new.alumno_id;
  insert into public.emails_salida (para, tipo, clave_unica, datos)
  select r.email, 12, '12:' || new.id || ':' || r.id,
         jsonb_build_object('nombre', r.nombre, 'alumno', v_alumno, 'clase', v_clase, 'entregable', new.id)
  from public.perfiles r
  where r.rol in ('revisor','admin') and r.avisos_email and r.estado = 'activo'
  on conflict (clave_unica) do nothing;
  return null;
end $$;
create trigger entregable_enviado after insert on public.entregables for each row execute function public.entregable_enviado();

-- Revisar: solo un envío que espera revisión, a «aprobado» o «a_corregir» (con feedback). Quién y cuándo, del servidor
create function public.entregable_antes_de_revisar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado is distinct from old.estado then
    if old.estado <> 'enviado' then raise exception 'ya_revisado' using errcode = 'P0001'; end if;
    if new.estado = 'enviado' then raise exception 'estado_no_valido' using errcode = 'P0001'; end if;
    if new.estado = 'a_corregir' and coalesce(btrim(new.feedback), '') = '' then raise exception 'falta_feedback' using errcode = 'P0001'; end if;
    new.revisado_por := (select auth.uid());
    new.revisado_en := now();
  elsif old.estado <> 'enviado' and new.feedback is distinct from old.feedback then
    raise exception 'ya_revisado' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger entregable_antes_de_revisar before update on public.entregables for each row execute function public.entregable_antes_de_revisar();

-- Revisado: notificación al alumno, email 11 (si tiene los avisos activados) y, si se aprueba, +30 (una vez por clase)
create function public.entregable_revisado() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.perfiles; v_clase text := public.nombre_clase(new.clase_id); v_enlace text := public.enlace_clase(new.clase_id) || '#activo';
        v_aprobado boolean := new.estado = 'aprobado';
begin
  select * into p from public.perfiles where id = new.alumno_id;
  insert into public.notificaciones (alumno_id, tipo, texto, enlace) values (new.alumno_id, 'entregable',
    case when v_aprobado then 'Tu entregable de ' || v_clase || ' está aprobado. +' || coalesce((select (valor ->> 'entregable_aprobado')::int from public.ajustes where clave = 'puntos'), 0) || ' puntos'
         else 'Tu entregable de ' || v_clase || ' necesita cambios. Mira el feedback del equipo' end,
    v_enlace);
  if p.avisos_email then
    insert into public.emails_salida (para, tipo, clave_unica, datos)
    values (p.email, 11, '11:' || new.id,
            jsonb_build_object('nombre', p.nombre, 'clase', v_clase, 'aprobado', v_aprobado, 'feedback', new.feedback, 'enlace', v_enlace))
    on conflict (clave_unica) do nothing;
  end if;
  if v_aprobado then perform public.sumar_puntos(new.alumno_id, 'entregable_aprobado', new.clase_id); end if;
  return null;
end $$;
create trigger entregable_revisado after update of estado on public.entregables
  for each row when (old.estado is distinct from new.estado) execute function public.entregable_revisado();

revoke execute on function public.puntos_por_progreso(), public.entregable_antes_de_enviar(), public.entregable_enviado(),
  public.entregable_antes_de_revisar(), public.entregable_revisado() from public, anon, authenticated;

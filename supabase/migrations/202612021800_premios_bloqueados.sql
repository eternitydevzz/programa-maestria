-- Premios ya canjeados fuera de la academia (Cristian, 2 dic): a esos alumnos les salen bloqueados («Ya canjeado») y
-- canjear() los rechaza. No tocan su saldo ni dan estrella. Los escribe el equipo (admin) o el servidor.
create table public.premios_bloqueados (
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  premio text not null check (premio in ('vip_1500', 'pro_club_2000', 'max_3000', 'max_presencial_5000')),
  fecha timestamptz not null default now(),
  primary key (alumno_id, premio)
);
alter table public.premios_bloqueados enable row level security;
revoke all on public.premios_bloqueados from anon;
create policy "ver mis premios bloqueados" on public.premios_bloqueados for select using (alumno_id = (select auth.uid()) or public.es_equipo());
create policy "admin bloquea premios" on public.premios_bloqueados for all using (public.es_admin()) with check (public.es_admin());

-- canjear() igual que en 202612021500_oleada4.sql, más la comprobación del premio bloqueado
create or replace function public.canjear(p_premio text, p_opcion text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_puntos int; v_id uuid; v_nombre text;
begin
  if v_uid is null or not public.tiene_extra('canjear') then raise exception 'sin_permiso' using errcode = '42501'; end if;
  v_puntos := case p_premio when 'vip_1500' then 1500 when 'pro_club_2000' then 2000 when 'max_3000' then 3000 when 'max_presencial_5000' then 5000 end;
  if v_puntos is null then raise exception 'premio_no_valido' using errcode = '22023'; end if;
  if exists (select 1 from public.premios_bloqueados where alumno_id = v_uid and premio = p_premio) then raise exception 'premio_ya_canjeado' using errcode = '22023'; end if;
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

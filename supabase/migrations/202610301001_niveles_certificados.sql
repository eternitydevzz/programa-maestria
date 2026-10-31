-- Fase 8 (C1): certificados por nivel (técnico §3.2, §3.6 y §8.11). Solo añade: sumar_puntos() (B1) no se toca; un
-- trigger nuevo after insert on puntos llama a revisar_nivel(). nivel_alumno() (B1, 0503) decide el nivel.
-- `nivel` es texto con las 5 claves (no un tipo: chocaría con el nombre de la función nivel_alumno; director, 31 oct).

create table public.certificados (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  nivel text not null check (nivel in ('aprendiz','explorador','mago','maestro','gran_maestro')),
  plan public.plan_alumno not null,
  codigo text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 10)),
  ruta_pdf text,                                                 -- se llena la primera vez que se descarga (§8.11)
  emitido_por text not null default 'auto' check (emitido_por in ('auto','admin')),
  celebrado boolean not null default false,                      -- la celebración sale una sola vez
  fecha timestamptz not null default now(),
  unique (alumno_id, nivel)
);
alter table public.certificados enable row level security;
-- Sin políticas de escritura: escriben las funciones de abajo y el servidor (ruta_pdf, con la clave de servicio)
create policy "mis certificados" on public.certificados for select
  using (alumno_id = (select auth.uid()) or public.mi_rol() in ('admin','revisor'));

-- Nombre del nivel en la forma del alumno («Maga», «Exploradora»…), de ajustes.niveles
create function public.nombre_nivel(p_nivel text, p_tratamiento text) returns text
language sql stable security definer set search_path = '' as $$
  select case when p_tratamiento = 'femenino' then n->>'f' else n->>'m' end
  from jsonb_array_elements(coalesce((select valor from public.ajustes where clave = 'niveles'), '[]'::jsonb)) n
  where n->>'nivel' = p_nivel
$$;
revoke execute on function public.nombre_nivel(text, text) from public, anon, authenticated;

-- Crea un certificado con su notificación, el email 22 (si tiene los avisos activados) y el evento de GHL (salvo
-- cuentas de prueba). Devuelve false si ya lo tenía.
create function public.crear_certificado(p_alumno uuid, p_nivel text, p_por text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare p public.perfiles; v_codigo text; v_nombre text;
begin
  select * into p from public.perfiles where id = p_alumno and rol = 'alumno';
  if not found then return false; end if;
  insert into public.certificados (alumno_id, nivel, plan, emitido_por) values (p_alumno, p_nivel, p.plan, p_por)
    on conflict (alumno_id, nivel) do nothing
    returning codigo into v_codigo;
  if v_codigo is null then return false; end if;
  v_nombre := public.nombre_nivel(p_nivel, p.tratamiento);
  insert into public.notificaciones (alumno_id, tipo, texto, enlace)
    values (p_alumno, 'nivel', '¡Subiste de nivel! Ya eres ' || v_nombre || '. Descarga tu certificado.', '/perfil#certificados');
  if p.avisos_email and not p.email_rebota then
    insert into public.emails_salida (para, tipo, clave_unica, datos)
      values (p.email, 22, '22:' || p_alumno || ':' || p_nivel,
              jsonb_build_object('nombre', split_part(btrim(p.nombre), ' ', 1), 'nivel', v_nombre, 'codigo', v_codigo))
      on conflict (clave_unica) do nothing;
  end if;
  if not p.es_prueba then
    insert into public.eventos_ghl (tipo, datos)
      values ('nivel_nuevo', jsonb_build_object('email', p.email, 'nombre', p.nombre, 'plan', p.plan, 'nivel', p_nivel));
  end if;
  return true;
end $$;
revoke execute on function public.crear_certificado(uuid, text, text) from public, anon, authenticated;

-- El certificado de cada nivel alcanzado que falte (si sube dos de golpe, los dos). Se recorre de menor a mayor.
create function public.revisar_nivel(p_alumno uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare v_nivel text; n jsonb; v_nuevos int := 0;
begin
  if not exists (select 1 from public.perfiles where id = p_alumno and rol = 'alumno') then return 0; end if;
  v_nivel := public.nivel_alumno(p_alumno) ->> 'nivel';
  if v_nivel is null then return 0; end if;
  for n in select value from jsonb_array_elements(coalesce((select valor from public.ajustes where clave = 'niveles'), '[]'::jsonb)) loop
    if public.crear_certificado(p_alumno, n->>'nivel', 'auto') then v_nuevos := v_nuevos + 1; end if;
    exit when n->>'nivel' = v_nivel;
  end loop;
  return v_nuevos;
end $$;
revoke execute on function public.revisar_nivel(uuid) from public, anon, authenticated;

-- Cada punto nuevo (clase, módulo, entregable, directo, ajuste del admin) revisa el nivel
create function public.revisar_nivel_tras_puntos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.revisar_nivel(new.alumno_id);
  return null;
end $$;
create trigger revisar_nivel_tras_puntos after insert on public.puntos for each row execute function public.revisar_nivel_tras_puntos();
revoke execute on function public.revisar_nivel_tras_puntos() from public, anon, authenticated;

-- El mío, al cargar la plataforma (requisito de días del Club sin esperar al cron; director, 31 oct: D3)
create function public.revisar_mi_nivel() returns int
language sql security definer set search_path = '' as $$
  select coalesce(public.revisar_nivel((select auth.uid())), 0) where (select auth.uid()) is not null
$$;
revoke execute on function public.revisar_mi_nivel() from public, anon;
grant execute on function public.revisar_mi_nivel() to authenticated;

-- Todos los alumnos con acceso (cron diario «niveles», Fase C). Solo el servidor
create function public.revisar_niveles_todos() returns int
language plpgsql security definer set search_path = '' as $$
declare a record; v_total int := 0;
begin
  for a in select id from public.perfiles where rol = 'alumno' and public.tiene_acceso(id) loop
    v_total := v_total + public.revisar_nivel(a.id);
  end loop;
  return v_total;
end $$;
revoke execute on function public.revisar_niveles_todos() from public, anon, authenticated;

-- La celebración ya se vio: solo los suyos
create function public.marcar_celebrado() returns void
language sql security definer set search_path = '' as $$
  update public.certificados set celebrado = true where alumno_id = (select auth.uid()) and not celebrado
$$;
revoke execute on function public.marcar_celebrado() from public, anon;
grant execute on function public.marcar_celebrado() to authenticated;

-- El admin emite a mano (Panel → ficha del alumno). Comprueba el rol dentro
create function public.emitir_certificado(p_alumno uuid, p_nivel text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  if p_nivel not in ('aprendiz','explorador','mago','maestro','gran_maestro') then raise exception 'nivel_no_valido' using errcode = '22023'; end if;
  return public.crear_certificado(p_alumno, p_nivel, 'admin');
end $$;
revoke execute on function public.emitir_certificado(uuid, text) from public, anon;
grant execute on function public.emitir_certificado(uuid, text) to authenticated;

-- Verificación pública: solo con el código. Nombre, nivel en su forma y fecha; nunca ids ni emails
create function public.verificar_certificado(p_codigo text) returns table (nombre text, nivel text, nivel_nombre text, fecha date)
language sql stable security definer set search_path = '' as $$
  select p.nombre, c.nivel, public.nombre_nivel(c.nivel, p.tratamiento), (c.fecha at time zone 'America/New_York')::date
  from public.certificados c join public.perfiles p on p.id = c.alumno_id
  where c.codigo = upper(btrim(p_codigo)) limit 1
$$;
revoke execute on function public.verificar_certificado(text) from public;
grant execute on function public.verificar_certificado(text) to anon, authenticated;

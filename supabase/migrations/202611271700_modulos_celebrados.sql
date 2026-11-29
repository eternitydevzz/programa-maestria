-- Fase 5: popup «¡Nuevo módulo desbloqueado!». Sale una vez por módulo, la primera vez que el alumno entra después de
-- que se abra. Se guarda en la base (no en el navegador) para que no se repita en otro dispositivo.
-- La primera llamada de cada alumno SIEMBRA lo que ya tiene abierto y devuelve [] : así a los alumnos actuales no les
-- salen N popups seguidos al desplegar, y lo que se abre el día del alta no se celebra (igual que el email 9).

create table public.modulos_celebrados (
  alumno_id uuid references public.perfiles(id) on delete cascade,
  modulo_id uuid references public.modulos(id) on delete cascade,
  fecha timestamptz not null default now(),
  primary key (alumno_id, modulo_id)
);
-- RLS sin políticas = sin acceso directo: solo se lee y se escribe con las dos funciones de abajo
alter table public.modulos_celebrados enable row level security;
revoke all on public.modulos_celebrados from anon, authenticated;

-- [{ id, titulo, slug, portada }] de los módulos abiertos (sin bonus) que el alumno todavía no ha celebrado
create function public.mis_modulos_nuevos() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_yo uuid := (select auth.uid());
  v_nuevos jsonb;
begin
  if not exists (select 1 from public.perfiles where id = v_yo and rol = 'alumno') then
    return '[]'::jsonb;
  end if;
  if not exists (select 1 from public.modulos_celebrados where alumno_id = v_yo) then
    insert into public.modulos_celebrados (alumno_id, modulo_id)
    select v_yo, m.id from public.modulos m where not m.es_bonus and public.modulo_abierto(v_yo, m.id)
    on conflict do nothing;
    return '[]'::jsonb;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'titulo', m.titulo, 'slug', m.slug, 'portada', m.portada)
                            order by m.orden), '[]'::jsonb)
  into v_nuevos
  from public.modulos m
  where not m.es_bonus and public.modulo_abierto(v_yo, m.id)
    and not exists (select 1 from public.modulos_celebrados c where c.alumno_id = v_yo and c.modulo_id = m.id);
  return v_nuevos;
end $$;
revoke execute on function public.mis_modulos_nuevos() from public, anon;
grant execute on function public.mis_modulos_nuevos() to authenticated;

-- Marca como celebrados los módulos que se enseñaron. Solo para quien llama y solo los que tiene abiertos
-- (un módulo cerrado no se puede marcar de antemano para saltarse el popup).
create function public.marcar_modulos_celebrados(p_ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  insert into public.modulos_celebrados (alumno_id, modulo_id)
  select p.id, m.id
  from public.perfiles p
  join public.modulos m on m.id = any(p_ids)
  where p.id = (select auth.uid()) and p.rol = 'alumno' and not m.es_bonus and public.modulo_abierto(p.id, m.id)
  on conflict do nothing;
$$;
revoke execute on function public.marcar_modulos_celebrados(uuid[]) from public, anon;
grant execute on function public.marcar_modulos_celebrados(uuid[]) to authenticated;

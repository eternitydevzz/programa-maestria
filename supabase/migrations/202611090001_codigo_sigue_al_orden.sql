-- El código de cada módulo sigue a su posición (Cristian, 9 nov: «tiene que coincidir siempre»): el 1.º es M01, el
-- 2.º M02… sin contar el bonus (B01 se queda). Se renumera al ordenar (ordenar_modulos, mismo cuerpo + la llamada) y al
-- borrar un módulo. Crear uno no hace falta: crearModulo ya lo pone al final con el número siguiente. Las URLs usan el
-- slug, así que no cambian. No se engancha a INSERT a propósito: el seed local tiene códigos que no siguen al orden y
-- las pruebas los usan.

create function public.renumerar_codigos_modulos() returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Dos pasos por el unique de codigo (un intercambio M05↔M06 chocaría a mitad): solo los que cambian
  with nuevo as (
    select id, 'M' || lpad(row_number() over (order by orden)::text, 2, '0') as codigo
    from public.modulos where not es_bonus
  )
  update public.modulos m set codigo = 'tmp-' || m.id from nuevo n where m.id = n.id and m.codigo <> n.codigo;
  with nuevo as (
    select id, 'M' || lpad(row_number() over (order by orden)::text, 2, '0') as codigo
    from public.modulos where not es_bonus
  )
  update public.modulos m set codigo = n.codigo from nuevo n where m.id = n.id and m.codigo <> n.codigo;
end $$;
revoke execute on function public.renumerar_codigos_modulos() from public, anon, authenticated;

-- Igual que en 202610300005 (comprueba el rol, lista entera, drip que sigue al orden) y al final renumera los códigos.
-- security definer en renumerar: la llama un editor/admin ya comprobado aquí arriba.
create or replace function public.ordenar_modulos(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if cardinality(p_ids) <> (select count(*) from public.modulos)
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x)
     or exists (select 1 from public.modulos m where not (m.id = any (p_ids))) then
    raise exception 'lista_incompleta' using errcode = '22023';
  end if;
  update public.modulos m set orden = x.pos
    from unnest(p_ids) with ordinality as x(id, pos)
   where m.id = x.id and m.orden <> x.pos;
  update public.modulos m set drip_membresia_semana = x.semana, drip_completo_semana = x.semana
    from (select id, case when n <= 6 then 1 else n - 5 end as semana
            from (select id, row_number() over (order by orden) as n from public.modulos where not es_bonus) y) x
   where m.id = x.id and (m.drip_membresia_semana <> x.semana or m.drip_completo_semana <> x.semana);
  perform public.renumerar_codigos_modulos_como_equipo();
end $$;

-- Puente con permiso solo para editor/admin (ordenar_modulos es invoker: quien la llama necesita poder ejecutarla)
create function public.renumerar_codigos_modulos_como_equipo() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  perform public.renumerar_codigos_modulos();
end $$;
revoke execute on function public.renumerar_codigos_modulos_como_equipo() from public, anon;
grant execute on function public.renumerar_codigos_modulos_como_equipo() to authenticated;

-- Al borrar un módulo, los de detrás suben un número
create function public.renumerar_codigos_tras_borrar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.renumerar_codigos_modulos();
  return null;
end $$;
revoke execute on function public.renumerar_codigos_tras_borrar() from public, anon, authenticated;
create trigger modulos_codigo_tras_borrar after delete on public.modulos
  for each statement execute function public.renumerar_codigos_tras_borrar();

-- Una vez ahora, con el orden que ya hay
select public.renumerar_codigos_modulos();

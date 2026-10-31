-- C2 (31 oct, autorizado por el director): fecha de publicación de cada clase para el aviso «Nueva clase» de Inicio
-- (plan §7.3). Solo añade: una columna, un trigger nuevo y una función; las políticas de clases no cambian.
alter table public.clases add column publicada_en timestamptz;
-- Las ya publicadas: su última modificación (no hay otra fecha mejor)
update public.clases set publicada_en = actualizado_en where estado = 'publicada';

-- Al pasar a publicada (al crearla o al cambiar el estado) se apunta la hora. Volver a borrador no la borra; si se
-- vuelve a publicar, cuenta como nueva otra vez.
create function public.poner_publicada_en() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.estado = 'publicada' and (tg_op = 'INSERT' or old.estado is distinct from 'publicada') then
    new.publicada_en := now();
  end if;
  return new;
end $$;
create trigger clases_publicada_en before insert or update of estado on public.clases
  for each row execute function public.poner_publicada_en();
revoke execute on function public.poner_publicada_en() from public, anon, authenticated;

-- Las clases publicadas en los últimos 7 días que el alumno tiene abiertas (clase_visible: plan, drip y acceso), la
-- más nueva primero. Solo la suya; sin ids.
create function public.mis_clases_nuevas() returns table (codigo text, slug text, num text, titulo text, portada text, publicada_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.codigo, m.slug, c.num, c.titulo, m.portada, c.publicada_en
  from public.clases c join public.modulos m on m.id = c.modulo_id
  where (select auth.uid()) is not null
    and c.publicada_en > now() - interval '7 days'
    and public.clase_visible((select auth.uid()), c.id)
  order by c.publicada_en desc
  limit 5
$$;
revoke execute on function public.mis_clases_nuevas() from public, anon;
grant execute on function public.mis_clases_nuevas() to authenticated;

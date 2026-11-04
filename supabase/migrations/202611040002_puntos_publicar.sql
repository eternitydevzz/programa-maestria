-- Puntos por publicar y comentar (Cristian, 4 nov): publicar en la Comunidad suma +10 y comentar pasa de +5 a +10.
-- Publicar: solo alumnos (no el equipo ni lo firmado como «Equipo Maestria»), como mucho 3 publicaciones con puntos al
-- día (del día del alumno, como comentar). Comentar sigue igual: una vez por publicación, no en lo propio, 5 al día.
-- Si se borra la publicación, los puntos se quedan (como al comentar; el tope del día limita la trampa).
-- Los puntos hacia atrás de las publicaciones que ya había van en 202611040003 (el valor nuevo de motivo_puntos no se
-- puede usar en la misma transacción en la que se añade).

alter type public.motivo_puntos add value if not exists 'publicacion';

update public.ajustes set valor = valor || '{"comentario": 10, "publicacion": 10}'::jsonb where clave = 'puntos';

create function public.puntos_por_publicacion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_hoy int;
begin
  if new.como_equipo or not exists (select 1 from public.perfiles where id = new.autor_id and rol = 'alumno') then return null; end if;
  select count(*) into v_hoy from public.puntos p join public.perfiles pf on pf.id = p.alumno_id
    where p.alumno_id = new.autor_id and p.motivo = 'publicacion'
      and (p.fecha at time zone coalesce(pf.zona_horaria, 'America/New_York'))::date = public.hoy_de(new.autor_id);
  if v_hoy >= 3 then return null; end if;
  perform public.sumar_puntos(new.autor_id, 'publicacion', new.id);
  return null;
end $$;
create trigger puntos_por_publicacion after insert on public.publicaciones for each row execute function public.puntos_por_publicacion();
revoke execute on function public.puntos_por_publicacion() from public, anon, authenticated;

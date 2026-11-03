-- Puntos por comentar en la Comunidad (Cristian, 3 nov). La app los prometía (Ranking, Inicio, Subir de nivel: +5,
-- ajustes.puntos.comentario) pero nada los sumaba desde la comunidad real. Reglas: solo alumnos; una vez por publicación
-- (la referencia es la publicación: el unique de puntos no deja repetir); no en lo propio; como mucho 5 al día del
-- alumno. revisar_nivel_tras_puntos ya sube de nivel si toca.
create function public.puntos_por_comentario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_autor_pub uuid; v_hoy int;
begin
  if new.como_equipo or not exists (select 1 from public.perfiles where id = new.autor_id and rol = 'alumno') then return null; end if;
  select autor_id into v_autor_pub from public.publicaciones where id = new.publicacion_id;
  if v_autor_pub = new.autor_id then return null; end if;
  select count(*) into v_hoy from public.puntos p join public.perfiles pf on pf.id = p.alumno_id
    where p.alumno_id = new.autor_id and p.motivo = 'comentario'
      and (p.fecha at time zone coalesce(pf.zona_horaria, 'America/New_York'))::date = public.hoy_de(new.autor_id);
  if v_hoy >= 5 then return null; end if;
  perform public.sumar_puntos(new.autor_id, 'comentario', new.publicacion_id);
  return null;
end $$;
create trigger puntos_por_comentario after insert on public.comentarios for each row execute function public.puntos_por_comentario();
revoke execute on function public.puntos_por_comentario() from public, anon, authenticated;

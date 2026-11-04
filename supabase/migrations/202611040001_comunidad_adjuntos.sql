-- Adjuntos en la Comunidad (Cristian, 4 nov): hasta 4 imágenes, una clase y un enlace en cada publicación y en cada
-- comentario. Las imágenes van al bucket privado «comunidad» y las sube el servidor (como la foto de perfil): el alumno
-- no tiene permiso sobre storage.objects; se enseñan con URL firmada. Aquí solo se guardan sus rutas, y solo pueden ser
-- de la carpeta de quien escribe (el autor lo pone el trigger firmar_comunidad, que va antes de estas comprobaciones).
-- El enlace se guarda tal cual (solo http/https) y academy no lo visita nunca.

-- Rutas de imágenes válidas: como mucho 4, todas «<autor>/<nombre>.webp»
create function public.imagenes_comunidad_validas(p_rutas text[], p_autor uuid) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(cardinality(p_rutas), 0) <= 4
     and not exists (select 1 from unnest(p_rutas) r where r !~ ('^' || p_autor::text || '/[A-Za-z0-9_-]+\.webp$'))
$$;

alter table public.publicaciones
  add column imagenes text[] not null default '{}',
  add column clase_id uuid references public.clases(id) on delete set null,
  add column enlace text,
  add constraint publicaciones_imagenes_validas check (public.imagenes_comunidad_validas(imagenes, autor_id)),
  add constraint publicaciones_enlace_valido check (enlace is null or (char_length(enlace) <= 500 and enlace ~ '^https?://[^\s<>"]+$'));

alter table public.comentarios
  add column imagenes text[] not null default '{}',
  add column clase_id uuid references public.clases(id) on delete set null,
  add column enlace text,
  add constraint comentarios_imagenes_validas check (public.imagenes_comunidad_validas(imagenes, autor_id)),
  add constraint comentarios_enlace_valido check (enlace is null or (char_length(enlace) <= 500 and enlace ~ '^https?://[^\s<>"]+$')),
  -- Un comentario puede ser solo una imagen, una clase o un enlace: el texto deja de ser obligatorio si hay adjunto
  drop constraint comentarios_texto_check,
  add constraint comentarios_texto_check check (
    char_length(texto) <= 2000
    and (char_length(btrim(texto)) >= 1 or cardinality(imagenes) > 0 or clase_id is not null or enlace is not null));

grant insert (imagenes, clase_id, enlace) on public.publicaciones to authenticated;
grant insert (imagenes, clase_id, enlace) on public.comentarios to authenticated;

-- Bucket privado, solo webp de hasta 2 MB (el servidor las deja en 1600 px antes de subirlas)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comunidad', 'comunidad', false, 2097152, array['image/webp'])
on conflict (id) do nothing;

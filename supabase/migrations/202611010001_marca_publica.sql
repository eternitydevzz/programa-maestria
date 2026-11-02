-- Logo de los emails (1 nov, Cristian): academy está protegida con el login de Vercel hasta el lanzamiento y Gmail no
-- puede descargar academy…/marca/logo.png (302 al login). Bucket PÚBLICO solo para imágenes de marca, con la URL
-- {SUPABASE_URL}/storage/v1/object/public/marca/logo.png. Sin políticas de escritura: solo sube la clave del servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('marca', 'marca', true, 1048576, array['image/png'])
on conflict (id) do nothing;

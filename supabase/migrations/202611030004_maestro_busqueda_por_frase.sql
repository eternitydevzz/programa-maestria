-- Maestro: la respuesta guardada se encuentra comparando la pregunta del alumno con CADA frase (la pregunta y cada
-- variante) por separado, y cuenta la que más se parece (Cristian, 3 nov). Antes se comparaba con todas juntas en un
-- texto largo y, con 3 variantes, ni la pregunta exacta llegaba al umbral (0,45): todo iba a la IA. Mismas reglas de
-- quién ve qué (publicada, clase visible, módulo abierto, con acceso), misma firma y mismos permisos.
create or replace function public.buscar_respuesta_guardada(q text) returns table (id uuid, respuesta text, clase_id uuid, parecido real)
language sql stable security definer set search_path = '' as $$
  with entrada as (select lower(public.unaccent_inmutable(q)) as t),
  candidatas as (
    select r.id, r.respuesta, r.clase_id,
           (select max(extensions.similarity(lower(public.unaccent_inmutable(f)), (select t from entrada)))
              from unnest(array[r.pregunta] || r.variantes) as f) as parecido
    from public.respuestas_guardadas r
    where r.estado = 'publicada'
      and (r.clase_id is null or public.clase_visible((select auth.uid()), r.clase_id))
      and (r.modulo_id is null or public.modulo_abierto((select auth.uid()), r.modulo_id))
      and public.tiene_acceso((select auth.uid()))
  )
  select c.id, c.respuesta, c.clase_id, c.parecido from candidatas c
  where c.parecido >= coalesce((select (valor #>> '{}')::real from public.ajustes where clave = 'maestro_umbral_texto'), 0.45)
  order by c.parecido desc limit 1
$$;

-- Fase 6 · A3b (Biblioteca y buscador). Solo añade: no cambia ninguna tabla, función ni política que exista.

-- Los 58 PDF de las guías de la Biblioteca: bucket privado (se sirven con URL firmada de 60 s desde /api/recursos/[slug]
-- después de comprobar el acceso). El más grande pesa 2,9 MB (medido el 31 oct): límite 10 MB. Las portadas van al
-- bucket público «portadas» que ya existe (biblioteca/<slug>.webp).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('biblioteca', 'biblioteca', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Buscador global (plan técnico §3.6, Fase 6). Respeta clase_visible: el texto de una clase que el alumno no tiene
-- abierta (drip, «solo completo» en el Club) no sale, ni su fragmento. Los Sistemas, solo con tiene_extra('sistemas').
-- Los recursos de la Biblioteca los ven los dos planes con acceso (§7.20).
create function public.buscar(q text) returns table (tipo text, titulo text, enlace text, fragmento text)
language sql stable security definer set search_path = '' as $$
  with consulta as (select websearch_to_tsquery('spanish', q) as tq),
       yo as (select (select auth.uid()) as uid)
  (select 'clase', c.titulo, '/classroom/' || m.slug || '/' || c.num,
          ts_headline('spanish', coalesce(cc.resumen, '') || ' ' || coalesce(cc.transcripcion, ''), consulta.tq,
                      'MaxFragments=1, MinWords=10, MaxWords=25, StartSel=«, StopSel=»')
   from public.clases_contenido cc
   join public.clases c on c.id = cc.clase_id
   join public.modulos m on m.id = c.modulo_id, consulta, yo
   where cc.fts @@ consulta.tq and public.clase_visible(yo.uid, c.id)
   order by ts_rank(cc.fts, consulta.tq) desc limit 20)
  union all
  (select 'recurso', r.titulo, '/recursos/' || r.slug, r.tipo
   from public.recursos r, consulta, yo
   where r.fts @@ consulta.tq and (public.tiene_acceso(yo.uid) or public.es_equipo())
   order by ts_rank(r.fts, consulta.tq) desc limit 20)
  union all
  (select 'sistema', s.titulo, '/sistemas/' || s.slug, s.resumen
   from public.sistemas s, consulta
   where s.estado = 'publicada' and public.tiene_extra('sistemas')
     and to_tsvector('spanish', s.titulo || ' ' || coalesce(s.resumen, '')) @@ consulta.tq limit 20)
$$;
revoke execute on function public.buscar(text) from public, anon;
grant execute on function public.buscar(text) to authenticated;

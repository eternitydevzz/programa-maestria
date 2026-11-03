-- Buscador global sin las clases en vídeo de la Biblioteca (Cristian, 3 nov: «Quitarlo todo»). Igual que 202610300702,
-- solo cambia la parte de recursos: r.tipo <> 'Clase'.
create or replace function public.buscar(q text) returns table (tipo text, titulo text, enlace text, fragmento text)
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
   where r.fts @@ consulta.tq and r.tipo <> 'Clase' and (public.tiene_acceso(yo.uid) or public.es_equipo())
   order by ts_rank(r.fts, consulta.tq) desc limit 20)
  union all
  (select 'sistema', s.titulo, '/sistemas/' || s.slug, s.resumen
   from public.sistemas s, consulta
   where s.estado = 'publicada' and public.tiene_extra('sistemas')
     and to_tsvector('spanish', s.titulo || ' ' || coalesce(s.resumen, '')) @@ consulta.tq limit 20)
$$;

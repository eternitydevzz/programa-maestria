-- Fase 3 · entrega 3 (A1): las faq[] de «Generar con IA» van a respuestas_guardadas en borrador (origen 'ia_clase'),
-- para Maestro. Al aceptar el bloque se SUSTITUYEN solo los borradores ia_clase de esa clase (Cristian, 30 oct): nunca
-- se tocan las publicadas ni las del equipo. Solo añade: no cambia ninguna tabla, función ni política que ya exista.
-- security invoker: corre con los permisos de quien llama, así que la RLS de respuestas_guardadas («editor y admin
-- escriben») sigue mandando; la comprobación del rol de arriba solo da un error más claro.
create function public.reemplazar_faq_ia(p_clase uuid, p_faq jsonb) returns int
language plpgsql security invoker set search_path = '' as $$
declare
  v_modulo uuid;
  v_n int;
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  select modulo_id into v_modulo from public.clases where id = p_clase;
  if v_modulo is null then
    raise exception 'no_existe' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_faq) is distinct from 'array' or jsonb_array_length(p_faq) > 10
     or exists (select 1 from jsonb_array_elements(p_faq) f
                where coalesce(btrim(f->>'pregunta'), '') = '' or coalesce(btrim(f->>'respuesta'), '') = ''
                   or length(f->>'pregunta') > 300 or length(f->>'respuesta') > 2000) then
    raise exception 'datos' using errcode = '22023';
  end if;

  delete from public.respuestas_guardadas
  where clase_id = p_clase and origen = 'ia_clase' and estado = 'borrador';

  insert into public.respuestas_guardadas (pregunta, respuesta, clase_id, modulo_id, origen, estado, actualizada_por)
  select btrim(f->>'pregunta'), btrim(f->>'respuesta'), p_clase, v_modulo, 'ia_clase', 'borrador', (select auth.uid())
  from jsonb_array_elements(p_faq) with ordinality as x(f, n)
  order by n;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke execute on function public.reemplazar_faq_ia(uuid, jsonb) from public, anon;
grant execute on function public.reemplazar_faq_ia(uuid, jsonb) to authenticated;

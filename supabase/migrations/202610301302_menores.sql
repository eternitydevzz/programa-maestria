-- Fase L · L4 (31 oct): menores. Ordenar Sistemas en una sola transacción, tres índices que faltaban y search_path fijo en
-- el hook del JWT. Solo añade.

-- Ordenar Sistemas como ordenar_modulos (0005): todo o nada, con la lista entera y sin repetidos. security invoker: RLS
-- («editor y admin escriben») sigue mandando; además comprueba el rol al empezar.
create function public.ordenar_sistemas(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if cardinality(p_ids) <> (select count(*) from public.sistemas)
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x)
     or exists (select 1 from public.sistemas s where not (s.id = any (p_ids))) then
    raise exception 'lista_incompleta' using errcode = '22023';
  end if;
  update public.sistemas s set orden = x.pos
    from unnest(p_ids) with ordinality as x(id, pos)
   where s.id = x.id and s.orden is distinct from x.pos;
end $$;
revoke execute on function public.ordenar_sistemas(uuid[]) from public, anon;
grant execute on function public.ordenar_sistemas(uuid[]) to authenticated;

-- Índices: auditoría por objeto (ficha del alumno, borrados), la cola por destinatario (borrado de datos y rebotes) y
-- entregables por clase (bandeja y CSV por clase)
create index if not exists auditoria_objeto_idx on public.auditoria (objeto);
create index if not exists emails_salida_para_idx on public.emails_salida (para);
create index if not exists entregables_clase_id_idx on public.entregables (clase_id);

-- El hook del JWT ya nombra todo con su esquema: con search_path vacío nadie le cuela otra tabla «perfiles»
alter function public.custom_access_token_hook(jsonb) set search_path = '';

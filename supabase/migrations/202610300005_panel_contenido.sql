-- Fase 3 · entrega 1: panel de contenido (§8.4). Ordenar módulos y guardar la estructura de los módulos
-- tocados (grupos y clases) en una sola transacción. security invoker: se ejecutan como el usuario, así que
-- RLS («editor y admin escriben») sigue mandando; además comprueban el rol al empezar.

create function public.ordenar_modulos(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  -- Tiene que venir la lista entera, sin repetidos (si no, el orden quedaría a medias)
  if cardinality(p_ids) <> (select count(*) from public.modulos)
     or cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x)
     or exists (select 1 from public.modulos m where not (m.id = any (p_ids))) then
    raise exception 'lista_incompleta' using errcode = '22023';
  end if;
  update public.modulos m set orden = x.pos
    from unnest(p_ids) with ordinality as x(id, pos)
   where m.id = x.id and m.orden <> x.pos;
  -- El drip sigue al orden (Cristian, 30 oct; §2): los 6 primeros en la semana 1 y luego uno por semana
  -- (2, 3, 4…), en los dos planes. El bonus no cuenta. Se puede ajustar a mano después en la vista «Drip».
  update public.modulos m set drip_membresia_semana = x.semana, drip_completo_semana = x.semana
    from (select id, case when n <= 6 then 1 else n - 5 end as semana
            from (select id, row_number() over (order by orden) as n from public.modulos where not es_bonus) y) x
   where m.id = x.id and (m.drip_membresia_semana <> x.semana or m.drip_completo_semana <> x.semana);
end $$;

-- p: [{"modulo": uuid, "grupos": [{"grupo": uuid, "clases": [uuid, …]}, …]}, …]
-- Cada clase queda en su módulo y grupo, en ese orden, y se renumera 01, 02… (el número va en la URL).
-- También se renumera el módulo del que sale una clase aunque no venga en la lista.
create function public.guardar_estructura(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_mod jsonb; v_gr jsonb; v_cl text;
  v_modulo uuid; v_grupo uuid; v_gi int; v_ci int;
  v_afectados uuid[];
begin
  if coalesce(public.mi_rol()::text, '') not in ('editor', 'admin') then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  if jsonb_typeof(p) <> 'array' then raise exception 'datos' using errcode = '22023'; end if;

  select coalesce(array_agg(distinct c.modulo_id), '{}') into v_afectados
    from public.clases c
   where c.id in (select (jsonb_array_elements_text(g -> 'clases'))::uuid
                    from jsonb_array_elements(p) m, jsonb_array_elements(m -> 'grupos') g);
  v_afectados := v_afectados || array(select (m ->> 'modulo')::uuid from jsonb_array_elements(p) m);

  for v_mod in select * from jsonb_array_elements(p) loop
    v_modulo := (v_mod ->> 'modulo')::uuid;
    v_gi := 0; v_ci := 0;
    for v_gr in select * from jsonb_array_elements(v_mod -> 'grupos') loop
      v_gi := v_gi + 1;
      v_grupo := (v_gr ->> 'grupo')::uuid;
      update public.grupos set orden = v_gi where id = v_grupo and modulo_id = v_modulo;
      if not found then raise exception 'grupo_no_es_del_modulo' using errcode = '22023'; end if;
      for v_cl in select * from jsonb_array_elements_text(v_gr -> 'clases') loop
        v_ci := v_ci + 1;
        -- número provisional único: (modulo_id, num) no se puede repetir mientras se mueve
        update public.clases set modulo_id = v_modulo, grupo_id = v_grupo, orden = v_ci, num = '~' || id::text
         where id = v_cl::uuid;
        if not found then raise exception 'clase_no_existe' using errcode = '22023'; end if;
      end loop;
    end loop;
  end loop;

  -- Números definitivos según el orden nuevo, en dos pasos (primero todos provisionales)
  update public.clases c set num = '~' || c.id::text
   where c.modulo_id = any (v_afectados) and left(c.num, 1) <> '~';
  update public.clases c set num = lpad(x.n::text, 2, '0'), orden = x.n
    from (select c2.id, row_number() over (partition by c2.modulo_id order by g.orden, c2.orden) as n
            from public.clases c2 join public.grupos g on g.id = c2.grupo_id
           where c2.modulo_id = any (v_afectados)) x
   where c.id = x.id;
end $$;

revoke execute on function public.ordenar_modulos(uuid[]) from public, anon;
revoke execute on function public.guardar_estructura(jsonb) from public, anon;
grant execute on function public.ordenar_modulos(uuid[]) to authenticated;
grant execute on function public.guardar_estructura(jsonb) to authenticated;

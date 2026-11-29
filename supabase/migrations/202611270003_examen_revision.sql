-- Exámenes, parte 2 (Jose, 27 nov): «Ver los fallos explicados» con «la correcta y por qué». Cada pregunta puede llevar
-- "e" (explicación). corregir_test() devuelve además «revision»: SOLO de las falladas, su correcta y su explicación
-- (antes de corregir no salen nunca: test_para_hacer sigue sin «c» ni «e»). Y dos lecturas para la clase y el Classroom:
-- mi_examen_modulo() (el examen del módulo con su mejor nota) y mis_modulos_bloqueados() (cerrados solo por un examen).

create or replace function public.corregir_test(p_test uuid, p_respuestas int[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.tests; v_uid uuid := (select auth.uid()); v_total int; v_aciertos int := 0; v_falladas int[] := '{}';
        v_aprobado boolean; v_ya boolean; v_puntos int := 0; i int; v_revision jsonb := '[]'::jsonb;
begin
  if v_uid is null or not public.test_disponible(p_test) then raise exception 'no_disponible' using errcode = '42501'; end if;
  if (select count(*) from public.intentos_test where test_id = p_test and alumno_id = v_uid and fecha > now() - interval '1 day') >= 10 then
    raise exception 'demasiados_intentos' using errcode = '22023';
  end if;
  select * into t from public.tests where id = p_test;
  v_total := jsonb_array_length(t.preguntas);
  if coalesce(array_length(p_respuestas, 1), 0) <> v_total then raise exception 'respuestas' using errcode = '22023'; end if;
  for i in 1..v_total loop
    if p_respuestas[i] = (t.preguntas -> (i - 1) ->> 'c')::int then v_aciertos := v_aciertos + 1;
    else
      v_falladas := v_falladas || i;
      v_revision := v_revision || jsonb_build_object('i', i, 'correcta', (t.preguntas -> (i - 1) ->> 'c')::int, 'explicacion', t.preguntas -> (i - 1) ->> 'e');
    end if;
  end loop;
  v_aprobado := v_aciertos * 100 >= v_total * 80;
  v_ya := exists (select 1 from public.intentos_test where test_id = p_test and alumno_id = v_uid and aprobado);
  -- Solo los alumnos suman puntos (el equipo prueba sin sumar)
  if v_aprobado and not v_ya and exists (select 1 from public.perfiles where id = v_uid and rol = 'alumno') then
    if t.modulo_id is not null then
      v_puntos := coalesce((select (valor ->> 'test')::int from public.ajustes where clave = 'puntos'), 0);
      insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_uid, 'test', p_test, v_puntos)
        on conflict (alumno_id, motivo, referencia) do nothing;
    else
      v_puntos := greatest((public.nivel_alumno(v_uid) ->> 'faltan_puntos')::int, 0);
      if v_puntos > 0 then
        insert into public.puntos (alumno_id, motivo, referencia, puntos) values (v_uid, 'test_nivel', p_test, v_puntos)
          on conflict (alumno_id, motivo, referencia) do nothing;
      end if;
    end if;
  end if;
  insert into public.intentos_test (test_id, alumno_id, aciertos, total, aprobado, puntos) values (p_test, v_uid, v_aciertos, v_total, v_aprobado, v_puntos);
  return jsonb_build_object('aciertos', v_aciertos, 'total', v_total, 'aprobado', v_aprobado, 'puntos', v_puntos, 'ya_aprobado', v_ya,
    'falladas', to_jsonb(v_falladas), 'revision', v_revision);
end $$;

-- El examen de un módulo para quien pregunta (si puede hacerlo): id, título, si lo aprobó y su mejor nota («8/10»)
create function public.mi_examen_modulo(p_modulo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'titulo', t.titulo,
    'aprobado', exists (select 1 from public.intentos_test i where i.test_id = t.id and i.alumno_id = (select auth.uid()) and i.aprobado),
    'mejor', (select i.aciertos || '/' || i.total from public.intentos_test i where i.test_id = t.id and i.alumno_id = (select auth.uid())
              order by i.aciertos desc, i.fecha desc limit 1))
  from public.tests t where t.modulo_id = p_modulo and public.test_disponible(t.id)
$$;
revoke execute on function public.mi_examen_modulo(uuid) from public, anon;
grant execute on function public.mi_examen_modulo(uuid) to authenticated;

-- Módulos que le tocan por plan y semana pero siguen cerrados solo por el examen del anterior: [{modulo_id, anterior_titulo}]
create function public.mis_modulos_bloqueados() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('modulo_id', m.id, 'anterior_titulo', a.titulo) order by m.orden), '[]'::jsonb)
  from public.modulos m
  join public.perfiles p on p.id = (select auth.uid())
  join public.modulos a on a.id = public.modulo_anterior_de(p.id, m.id)
  where p.rol = 'alumno' and m.estado = 'publicada' and not m.oculto and not m.proximamente and not m.es_bonus
    and ((p.plan = 'membresia' and m.en_membresia) or (p.plan = 'completo' and m.en_completo))
    and (case when m.desbloqueo_fecha is not null then public.hoy_de(p.id) >= m.desbloqueo_fecha
              when p.plan = 'membresia' then public.semana_del_alumno(p.id) >= m.drip_membresia_semana
              else public.semana_del_alumno(p.id) >= m.drip_completo_semana end)
    and not exists (select 1 from public.modulos_avisados av where av.alumno_id = p.id and av.modulo_id = m.id)
    and not public.examen_previo_ok(p.id, m.id)
$$;
revoke execute on function public.mis_modulos_bloqueados() from public, anon;
grant execute on function public.mis_modulos_bloqueados() to authenticated;

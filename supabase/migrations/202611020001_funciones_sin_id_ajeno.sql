-- Seguridad antes de lanzar (Cristian, 1 nov): las 5 funciones que reciben el id de un alumno (tiene_acceso, hoy_de,
-- semana_del_alumno, modulo_abierto, clase_visible) se podían llamar por la API con el id de OTRO alumno, con sesión o
-- sin ella, y decían si tiene acceso, su día, su semana y qué tiene abierto. Ahora solo las usan las funciones del
-- servidor (security definer: corren como su dueño y no necesitan este permiso). Las políticas RLS, que corren con el
-- rol de quien consulta, pasan a dos funciones sin id que solo miran a quien pregunta (sin sesión: false).
-- motivo_candado no está: ya usaba auth.uid() y no recibe ningún id.

create function public.tengo_acceso() returns boolean language sql stable security definer set search_path = '' as $$
  select public.tiene_acceso((select auth.uid()))
$$;

create function public.veo_clase(p_clase uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.clase_visible((select auth.uid()), p_clase)
$$;

revoke execute on function public.tengo_acceso(), public.veo_clase(uuid) from public;
grant execute on function public.tengo_acceso(), public.veo_clase(uuid) to anon, authenticated;

alter policy "anuncios activos" on public.anuncios
  using (activo and desde <= now() and (hasta is null or hasta > now()) and (select public.tengo_acceso()));
alter policy "recursos con acceso" on public.recursos
  using (public.es_equipo() or (select public.tengo_acceso()));
alter policy "ver módulos de mi plan" on public.modulos using (
  public.es_equipo() or (estado = 'publicada' and not oculto and (select public.tengo_acceso())
    and exists (select 1 from public.perfiles p where p.id = (select auth.uid())
                and ((p.plan = 'membresia' and en_membresia) or (p.plan = 'completo' and en_completo)))));
alter policy "contenido si visible" on public.clases_contenido using (public.es_equipo() or public.veo_clase(clase_id));
alter policy "skills si visible" on public.skills using (public.es_equipo() or public.veo_clase(clase_id));
alter policy "archivos si visible" on public.archivos using (public.es_equipo() or public.veo_clase(clase_id));
alter policy "relacionados si visible" on public.clase_recursos using (public.es_equipo() or public.veo_clase(clase_id));
alter policy "enviar entregable" on public.entregables
  with check (alumno_id = (select auth.uid()) and public.tiene_extra('entregables') and public.veo_clase(clase_id));
alter policy "mis notas" on public.notas with check (alumno_id = (select auth.uid()) and public.veo_clase(clase_id));
alter policy "mis pasos" on public.pasos_hechos with check (alumno_id = (select auth.uid()) and public.veo_clase(clase_id));
alter policy "mi progreso" on public.progreso with check (alumno_id = (select auth.uid()) and public.veo_clase(clase_id));

revoke execute on function public.tiene_acceso(uuid), public.hoy_de(uuid), public.semana_del_alumno(uuid),
  public.modulo_abierto(uuid, uuid), public.clase_visible(uuid, uuid) from public, anon, authenticated;

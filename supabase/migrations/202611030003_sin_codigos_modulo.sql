-- Sin los códigos de módulo (M22…) en lo que lee el alumno (Cristian, 3 nov: no cuadran con el orden). Solo cambia el texto:
-- el aviso y el email 9 de «se abrió un módulo» llevan el título, y nombre_clase (emails de entregables) pasa a
-- «Título del módulo · Clase 01 · Título de la clase». Mismas firmas y mismos permisos; nada más cambia.
create or replace function public.nombre_clase(p_clase uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.titulo || ' · Clase ' || c.num || ' · ' || c.titulo from public.clases c join public.modulos m on m.id = c.modulo_id where c.id = p_clase
$$;

create or replace function public.avisar_modulos_abiertos() returns int
language plpgsql security definer set search_path = '' as $$
declare r record; v_avisados int := 0;
begin
  for r in
    select p.id as alumno_id, p.email, p.nombre, p.avisos_email, m.id as modulo_id, m.titulo, m.slug,
           (p.fecha_alta at time zone p.zona_horaria)::date as alta,
           coalesce(m.desbloqueo_fecha, (p.fecha_alta at time zone p.zona_horaria)::date
             + ((case when p.plan = 'membresia' then m.drip_membresia_semana else m.drip_completo_semana end) - 1) * 7) as abre
    from public.perfiles p cross join public.modulos m
    where p.rol = 'alumno' and not m.es_bonus and public.tiene_acceso(p.id) and public.modulo_abierto(p.id, m.id)
      and not exists (select 1 from public.modulos_avisados a where a.alumno_id = p.id and a.modulo_id = m.id)
  loop
    insert into public.modulos_avisados (alumno_id, modulo_id) values (r.alumno_id, r.modulo_id) on conflict do nothing;
    continue when r.abre <= r.alta or r.abre < public.hoy_de(r.alumno_id) - 7;
    insert into public.notificaciones (alumno_id, tipo, texto, enlace)
      values (r.alumno_id, 'modulo', 'Se abrió un módulo nuevo: ' || r.titulo, '/classroom/' || r.slug);
    if r.avisos_email then
      insert into public.emails_salida (para, tipo, clave_unica, datos)
      values (r.email, 9, '9:' || r.alumno_id || ':' || r.modulo_id,
              jsonb_build_object('nombre', r.nombre, 'modulo', r.titulo, 'enlace', '/classroom/' || r.slug))
      on conflict (clave_unica) do nothing;
    end if;
    v_avisados := v_avisados + 1;
  end loop;
  return v_avisados;
end $$;
revoke execute on function public.avisar_modulos_abiertos() from public, anon, authenticated;   -- solo el cron (clave del servidor)
revoke execute on function public.nombre_clase(uuid) from public, anon, authenticated;

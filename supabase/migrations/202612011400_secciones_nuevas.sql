-- Secciones nuevas (contrato C1, oleada 0; Cristian, 30 nov): carreras, tareas, bolsa, canjear, buzon y mentor.
-- Se guardan ocultas en ajustes.secciones: no se ven en producción hasta que su oleada esté en main y Cristian diga que se
-- enseñen (lo enciende el admin desde el engranaje). Lo que ya hubiera guardado para ellas se respeta.
insert into public.ajustes (clave, valor)
values ('secciones', '{"carreras": {"oculta": true}, "tareas": {"oculta": true}, "bolsa": {"oculta": true},
                       "canjear": {"oculta": true}, "buzon": {"oculta": true}, "mentor": {"oculta": true}}'::jsonb)
on conflict (clave) do update set valor = excluded.valor || public.ajustes.valor, actualizado_en = now();

-- Bolsa y Mentor, solo del completo por defecto (el Club ve candado). Misma lista que SOLO_COMPLETO en
-- src/lib/secciones/secciones.ts. Mismo cuerpo que 202611020004 con las 2 nuevas; mismos permisos
create or replace function public.seccion_abierta(p_seccion text, p_plan text) returns boolean
language sql stable security definer set search_path = '' as $$
  with def as (
    select case when p_plan = 'membresia' then p_seccion not in ('calendario', 'sistemas', 'simulador', 'bolsa', 'mentor') else p_plan = 'completo' end as plan_ok
  ), aj as (
    select a.valor -> p_seccion as s from public.ajustes a where a.clave = 'secciones'
  )
  select not coalesce(((select s from aj) ->> 'oculta')::boolean, false)
     and coalesce(((select s from aj) ->> case when p_plan = 'membresia' then 'club' else 'completo' end)::boolean, (select plan_ok from def))
     and p_plan in ('membresia', 'completo')
$$;
revoke execute on function public.seccion_abierta(text, text) from public, anon, authenticated;

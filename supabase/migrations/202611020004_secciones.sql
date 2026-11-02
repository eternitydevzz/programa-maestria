-- Secciones del menú con engranaje (Cristian, 2 nov): el admin oculta cada sección o elige si la ven el Club, el completo
-- o los dos. Se guarda en ajustes.secciones: {"<seccion>": {"oculta": bool, "club": bool, "completo": bool}}.
-- Lo que falta toma el valor de siempre: todo visible y para los dos planes, salvo Calendario (directos), Sistemas y
-- Simulador, que en el Club no. tiene_extra (la puerta de directos, sistemas y simulador en la base de datos) pasa a
-- leer esos ajustes; los entregables siguen siendo solo del completo.

create function public.seccion_abierta(p_seccion text, p_plan text) returns boolean
language sql stable security definer set search_path = '' as $$
  with def as (
    select case when p_plan = 'membresia' then p_seccion not in ('calendario', 'sistemas', 'simulador') else p_plan = 'completo' end as plan_ok
  ), aj as (
    select a.valor -> p_seccion as s from public.ajustes a where a.clave = 'secciones'
  )
  select not coalesce(((select s from aj) ->> 'oculta')::boolean, false)
     and coalesce(((select s from aj) ->> case when p_plan = 'membresia' then 'club' else 'completo' end)::boolean, (select plan_ok from def))
     and p_plan in ('membresia', 'completo')
$$;
revoke execute on function public.seccion_abierta(text, text) from public, anon, authenticated;

create or replace function public.tiene_extra(p_extra text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.tiene_acceso((select auth.uid()))
     and exists (
       select 1 from public.perfiles p where p.id = (select auth.uid())
         and case p_extra
               when 'entregables' then p.plan::text = 'completo'
               when 'directos' then public.seccion_abierta('calendario', p.plan::text)
               when 'sistemas' then public.seccion_abierta('sistemas', p.plan::text)
               when 'simulador' then public.seccion_abierta('simulador', p.plan::text)
               else false
             end)
$$;

-- Fase 6B: Panel → IA (plan §8.6c): gasto de 7 y 30 días y del mes, por herramienta, por alumno, por modelo y por mes, y el %
-- de preguntas de Maestro resueltas sin IA. Todo sale de generaciones_ia (cada llamada a Claude, apuntada con su coste).
-- Solo el admin. El gasto no se separa por cuentas de prueba: es dinero real. Solo añade.

create function public.panel_ia() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mes timestamptz := date_trunc('month', now() at time zone 'America/New_York') at time zone 'America/New_York';
        r jsonb;
begin
  if not public.es_admin() then raise exception 'sin_permiso' using errcode = '42501'; end if;
  select jsonb_build_object(
    'gasto_7',  (select coalesce(sum(coste), 0) from public.generaciones_ia where fecha >= now() - interval '7 days'),
    'gasto_30', (select coalesce(sum(coste), 0) from public.generaciones_ia where fecha >= now() - interval '30 days'),
    'gasto_mes', (select coalesce(sum(coste), 0) from public.generaciones_ia where fecha >= v_mes),
    'llamadas_30', (select count(*) from public.generaciones_ia where fecha >= now() - interval '30 days'),
    'maestro_total', (select count(*) from public.preguntas_maestro where fecha >= now() - interval '30 days'),
    'maestro_sin_ia', (select count(*) from public.preguntas_maestro where fecha >= now() - interval '30 days' and fuente = 'texto'),
    'por_herramienta', coalesce((select jsonb_agg(x order by x.gasto desc, x.herramienta) from (
        select herramienta, count(*)::int as llamadas, sum(coste) as gasto, sum(tokens_in + tokens_out)::bigint as tokens
        from public.generaciones_ia where fecha >= now() - interval '30 days' group by herramienta) x), '[]'::jsonb),
    'por_modelo', coalesce((select jsonb_agg(x order by x.gasto desc, x.modelo) from (
        select modelo, count(*)::int as llamadas, sum(coste) as gasto
        from public.generaciones_ia where fecha >= now() - interval '30 days' group by modelo) x), '[]'::jsonb),
    'por_alumno', coalesce((select jsonb_agg(x order by x.gasto desc, x.nombre) from (
        select coalesce(p.nombre, '—') as nombre, count(*)::int as llamadas, sum(g.coste) as gasto
        from public.generaciones_ia g join public.perfiles p on p.id = g.alumno_id
        where g.fecha >= now() - interval '30 days' and g.alumno_id is not null
        group by p.id, p.nombre order by sum(g.coste) desc, count(*) desc limit 20) x), '[]'::jsonb),
    'por_mes', coalesce((select jsonb_agg(x order by x.mes) from (
        select to_char(date_trunc('month', fecha at time zone 'America/New_York'), 'YYYY-MM') as mes, count(*)::int as llamadas, sum(coste) as gasto
        from public.generaciones_ia where fecha >= v_mes - interval '5 months' group by 1) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke execute on function public.panel_ia() from public, anon;
grant execute on function public.panel_ia() to authenticated;

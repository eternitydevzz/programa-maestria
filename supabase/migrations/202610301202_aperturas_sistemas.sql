-- Panel → Sistemas (plan §8.6e): cuántas veces se abre el repo de cada sistema. El alumno no escribe en sistemas, así
-- que el clic en «Ir al repo» llama a esta función: solo suma 1 a sistemas.aperturas, solo si tiene acceso a Sistemas
-- (completo con acceso; el equipo no cuenta) y solo en sistemas publicados.
create function public.contar_apertura_sistema(p_slug text) returns void
language sql volatile security definer set search_path = '' as $$
  update public.sistemas set aperturas = aperturas + 1
  where slug = p_slug and estado = 'publicada' and public.tiene_extra('sistemas') and not public.es_equipo()
$$;
revoke execute on function public.contar_apertura_sistema(text) from public, anon;
grant execute on function public.contar_apertura_sistema(text) to authenticated;

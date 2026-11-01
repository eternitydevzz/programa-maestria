-- Maestro: si Claude falla (error, corte a mitad o se niega a responder), el servidor devuelve el uso de IA del día
-- (Cristian, 1 nov). Solo añade: no cambia ninguna tabla, función ni política que exista.
-- Solo el servidor (como devolver_ayuda_simulador): si el alumno pudiera llamarla, se devolvería usos sin fin.
-- Nunca baja de 0 y no crea filas.
create function public.devolver_mensaje_maestro(p_alumno uuid) returns void
language sql security definer set search_path = '' as $$
  update public.uso_maestro set mensajes = mensajes - 1
  where alumno_id = p_alumno and dia = public.hoy_de(p_alumno) and mensajes > 0
$$;
revoke execute on function public.devolver_mensaje_maestro(uuid) from public, anon, authenticated;

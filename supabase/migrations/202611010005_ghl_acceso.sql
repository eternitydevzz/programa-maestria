-- GHL (Cristian, 1 nov): además del alta, a la cola van los cambios de acceso de un alumno real: pago fallido
-- (aviso_impago), pausado y baja. El cron «ghl» los envía al webhook. Las cuentas de prueba no. Solo añade.
create function public.ghl_cambio_acceso() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.es_prueba or new.rol <> 'alumno' then return null; end if;
  insert into public.eventos_ghl (tipo, datos)
  values ('acceso', jsonb_build_object('email', new.email, 'nombre', new.nombre, 'whatsapp', new.whatsapp, 'plan', new.plan,
                                       'origen', new.origen, 'estado', new.estado));
  return null;
end $$;
revoke execute on function public.ghl_cambio_acceso() from public, anon, authenticated;

create trigger ghl_cambio_acceso
  after update of estado on public.perfiles
  for each row when (new.estado is distinct from old.estado and new.estado in ('aviso_impago', 'pausado', 'baja'))
  execute function public.ghl_cambio_acceso();

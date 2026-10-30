-- Fase 5 (B2): la cola eventos_ghl se sigue llenando (el envío a GHL es de la Fase C, Cristian 31 oct). El «alta» ya lo
-- encola src/lib/alumnos.ts; aquí, «módulo terminado» cuando se suman los puntos de módulo. Solo encola; las cuentas
-- de prueba no. Y los ajustes nuevos de esta fase. Solo añade.

create function public.ghl_modulo_terminado() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.perfiles; m public.modulos;
begin
  if new.motivo <> 'modulo' then return null; end if;
  select * into p from public.perfiles where id = new.alumno_id;
  if p.es_prueba then return null; end if;
  select * into m from public.modulos where id = new.referencia;
  insert into public.eventos_ghl (tipo, datos)
  values ('modulo_terminado', jsonb_build_object('email', p.email, 'nombre', p.nombre, 'plan', p.plan, 'modulo', m.codigo, 'titulo', m.titulo));
  return null;
end $$;
create trigger ghl_modulo_terminado after insert on public.puntos for each row execute function public.ghl_modulo_terminado();
revoke execute on function public.ghl_modulo_terminado() from public, anon, authenticated;

insert into public.ajustes (clave, valor) values
  ('textos_emails', '{}'::jsonb),       -- Panel → Ajustes → Emails: {"13": {"asunto": …, "titulo": …, "texto": …, "boton": …}}
  ('csv_separador', '";"'::jsonb)       -- «;» para Excel en español (Cristian, 31 oct)
on conflict (clave) do nothing;

-- Avisos de los crons ya hechos (14, 18, 13 e «inactivo» de GHL), se envíe el email o no (avisos_email apagado):
-- así un aviso nunca se repite y emails_salida solo tiene envíos de verdad. Solo el servidor
create table public.avisos_hechos (clave text primary key, fecha timestamptz not null default now());
alter table public.avisos_hechos enable row level security;
revoke all on public.avisos_hechos from anon, authenticated;

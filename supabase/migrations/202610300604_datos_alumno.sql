-- Fase 5 (B2): datos del alumno (§16 del plan). Pedir que se borren = petición que aprueba el admin en la ficha, con aviso
-- de Stripe (Cristian, 31 oct). Al aprobarla se borra el usuario de Auth y, en cascada, todo lo suyo. Solo añade.

create table public.borrados_pedidos (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  motivo text check (char_length(motivo) <= 500),
  estado text not null default 'pendiente' check (estado in ('pendiente','rechazado')),   -- aprobado = la cuenta ya no existe
  pedido_en timestamptz not null default now(),
  revisado_por uuid references public.perfiles(id) on delete set null,
  revisado_en timestamptz
);
create unique index borrados_uno_pendiente on public.borrados_pedidos (alumno_id) where estado = 'pendiente';

alter table public.borrados_pedidos enable row level security;
create policy "mi petición"       on public.borrados_pedidos for select using (alumno_id = (select auth.uid()));
create policy "pedir el borrado"  on public.borrados_pedidos for insert with check (alumno_id = (select auth.uid()) and estado = 'pendiente');
create policy "admin lee borrados"    on public.borrados_pedidos for select using (public.es_admin());
create policy "admin revisa borrados" on public.borrados_pedidos for update using (public.es_admin()) with check (public.es_admin());
revoke all on public.borrados_pedidos from anon;
revoke insert, update, delete on public.borrados_pedidos from authenticated;
grant insert (alumno_id, motivo) on public.borrados_pedidos to authenticated;
grant update (estado, revisado_por, revisado_en) on public.borrados_pedidos to authenticated;

-- Registro de seguridad (Panel → Equipo): se busca por acción y fecha
create index on public.auditoria (accion, fecha desc);

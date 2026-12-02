-- Contrato C8 (oleada 3, mejora 12; maqueta notas-v2a «Cuaderno», Cristian 2 dic): notas libres, sin clase, además de
-- las de cada clase (public.notas, que no cambia). Solo las lee y escribe su alumno: nadie más, ni el admin.
create table public.notas_libres (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  titulo text not null default '' check (char_length(titulo) <= 120),
  texto text not null default '' check (char_length(texto) <= 20000),
  actualizada_en timestamptz not null default now()
);
create index on public.notas_libres (alumno_id, actualizada_en desc);
alter table public.notas_libres enable row level security;
-- Escribir solo con acceso (pausado o vencido: solo leer). tengo_acceso() y no tiene_acceso(uuid), que no pueden
-- llamar los alumnos (202611020001_funciones_sin_id_ajeno.sql)
create policy "mis notas libres: leer" on public.notas_libres for select using (alumno_id = (select auth.uid()));
create policy "mis notas libres: crear" on public.notas_libres for insert with check (alumno_id = (select auth.uid()) and public.tengo_acceso());
create policy "mis notas libres: cambiar" on public.notas_libres for update using (alumno_id = (select auth.uid()))
  with check (alumno_id = (select auth.uid()) and public.tengo_acceso());
create policy "mis notas libres: borrar" on public.notas_libres for delete using (alumno_id = (select auth.uid()));

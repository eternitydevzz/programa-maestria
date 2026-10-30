-- Fase 3 · entrega 2: editor de clase por pestañas (plan técnico §3.2 y §7).
-- El contenido de la clase lleva su versión, como clases y modulos: si otra persona guardó antes, «conflicto».
alter table public.clases_contenido add column actualizado_en timestamptz not null default now();
create trigger clases_contenido_actualizado before update on public.clases_contenido
  for each row execute function public.poner_actualizado_en();

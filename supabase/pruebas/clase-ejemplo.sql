-- Contenido DE EJEMPLO para M13 · Clase 01, solo para probar la página de clase en local (Fase 2).
-- El contenido real se escribe o se genera desde el panel (Fase 3). Uso: psql "$DB" -f supabase/pruebas/clase-ejemplo.sql
begin;
with c as (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M13' and c.num = '01')
insert into public.clases_contenido (clase_id, resumen, transcripcion, checklist, diagrama, prompts, tu_tarea, rubrica)
select id,
  'Antes de construir nada, eliges una sola herramienta para crear tus apps con IA y entiendes por qué esa y no otra: qué te deja hacer, cuánto cuesta y cómo encaja con lo que vas a vender.',
  E'[00:00] Texto de ejemplo de la transcripción de la clase.\n[00:42] Aquí hablamos de Claude Code, Lovable y Bolt.\n[01:15] Y de cómo elegir según tu cliente.',
  '["Ver la clase entera", "Apuntar qué tipo de app quieres construir primero", "Comparar las 3 herramientas con el prompt de abajo", "Elegir una y crear tu cuenta", "Escribir tu stack en Mis notas"]'::jsonb,
  '{"nodos":[{"id":"idea","titulo":"Tu idea","detalle":"Qué problema resuelve tu app para el cliente.","tipo":"inicio"},{"id":"herr","titulo":"La herramienta","detalle":"Claude Code, Lovable o Bolt según tu caso."},{"id":"app","titulo":"Tu app","detalle":"Lo que construyes con la herramienta elegida."},{"id":"cliente","titulo":"El cliente","detalle":"Quien paga por usarla.","tipo":"fin"}],"flechas":[{"de":"idea","a":"herr"},{"de":"herr","a":"app"},{"de":"app","a":"cliente"}]}'::jsonb,
  '[{"titulo":"Comparar herramientas","texto":"Quiero construir una [TIPO DE APP] para negocios de [NICHO] en EE. UU. Compara Claude Code, Lovable y Bolt para mi caso: qué puedo hacer con cada una, cuánto me cuesta al mes y cuál me recomiendas si mi nivel es [NIVEL]."}]'::jsonb,
  'Escribe qué herramienta elegiste, por qué, y la primera app que vas a construir con ella.',
  array['Explica por qué esa herramienta y no otra', 'Nombra una app concreta para un nicho concreto']
from c
on conflict (clase_id) do update set resumen = excluded.resumen, transcripcion = excluded.transcripcion, checklist = excluded.checklist, diagrama = excluded.diagrama, prompts = excluded.prompts, tu_tarea = excluded.tu_tarea, rubrica = excluded.rubrica;

delete from public.skills where clase_id = (select c.id from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M13' and c.num = '01');
insert into public.skills (clase_id, nombre, descripcion, formato, skill_md, texto_pegar, orden)
select c.id, 'Elegir stack', 'Le pide a Claude que te ayude a elegir herramienta con 5 preguntas.', 'ambos',
  E'---\nname: elegir-stack\ndescription: Ayuda a elegir la herramienta para construir una app con IA haciendo 5 preguntas.\n---\n\nHaz 5 preguntas cortas sobre la app y recomienda una herramienta con su porqué.',
  'Hazme 5 preguntas cortas sobre la app que quiero construir y recomiéndame Claude Code, Lovable o Bolt con su porqué.', 1
from public.clases c join public.modulos m on m.id = c.modulo_id where m.codigo = 'M13' and c.num = '01';

insert into public.recursos (tipo, slug, titulo, tema, datos) values ('Guía', 'claude-code-desde-cero', 'Claude Code desde cero', 'Claude', '{}')
on conflict (slug) do nothing;
insert into public.clase_recursos (clase_id, recurso_id, orden)
select c.id, r.id, 1 from public.clases c join public.modulos m on m.id = c.modulo_id, public.recursos r
where m.codigo = 'M13' and c.num = '01' and r.slug = 'claude-code-desde-cero'
on conflict do nothing;

-- Para probar los candados a mano: M13 abierto ya (el drip normal lo abre en la semana 12)
update public.modulos set desbloqueo_fecha = current_date where codigo = 'M13';
commit;

-- Contrato C5 (oleada 1, agente B; SPEC 5 y 5b; Cristian, 30 nov): el onboarding guarda el DNI/pasaporte, las 10
-- respuestas y cuándo vio el vídeo de bienvenida y el grupo de WhatsApp; el Club también firma contrato. Solo añade.
-- El DNI lo leen el propio alumno y el equipo (política «mi onboarding», 202611270001, sin cambios).
alter table public.onboarding
  add column dni text check (char_length(dni) between 3 and 40),
  add column respuestas jsonb,
  add column respuestas_en timestamptz,
  add column video_visto_en timestamptz,
  add column grupo_visto_en timestamptz;

alter table public.onboarding drop constraint onboarding_programa_check;
alter table public.onboarding add constraint onboarding_programa_check check (programa in ('grupal', 'vip', 'club'));
alter table public.contratos drop constraint contratos_programa_check;
alter table public.contratos add constraint contratos_programa_check check (programa in ('grupal', 'vip', 'club'));

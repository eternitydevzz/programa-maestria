-- Cristian (1 dic): dejar entrar a un alumno del completo sin firmar el contrato, por ahora. Lo marca el equipo a mano
-- (nadie escribe en onboarding desde el navegador). Al volver a false, la puerta le pide otra vez el contrato.
-- Va antes de 202612011300 y 202612011400 (PR #9 y #10, sin aplicar) para que db push no quede fuera de orden.
alter table public.onboarding add column contrato_aplazado boolean not null default false;

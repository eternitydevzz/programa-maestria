-- Fase 1B · Pagos con Stripe (plan técnico §3.2 y §8.1): suscripciones, eventos de Stripe (cada uno una vez),
-- descuentos al subir de plan (uno por alumno y subida) y aceptación de la renuncia al desistimiento.

create table public.suscripciones (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.perfiles(id) on delete cascade,
  stripe_subscription_id text unique,
  stripe_schedule_id text,
  stripe_checkout_id text unique,
  livemode boolean not null,
  plan public.plan_alumno not null,
  opcion text not null,                                          -- club_mensual, completo_3m… (ver src/lib/pagos/precios.ts)
  periodo text not null check (periodo in ('mensual','anual','plazos','unico')),
  estado text not null,                                          -- el de Stripe: active, past_due, canceled…, o 'pagado' (único)
  cuotas_total int,
  cuotas_pagadas int not null default 0,
  importe_centimos int,
  inicio_periodo timestamptz,
  fin_periodo timestamptz,
  impago_desde timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger suscripciones_actualizado before update on public.suscripciones for each row execute function public.poner_actualizado_en();
create index on public.suscripciones (alumno_id, creado_en desc);

create table public.eventos_stripe (
  id text primary key,                      -- id del evento de Stripe: si llega dos veces, la segunda no hace nada
  tipo text not null,
  livemode boolean not null,
  datos jsonb not null,
  resultado text check (resultado in ('aplicado','ignorado','error')),
  error text,
  procesado_en timestamptz not null default now()
);

-- El descuento al subir del Club al completo no se puede aplicar dos veces (plan Fase 1B)
create table public.descuentos_subida (
  alumno_id uuid primary key references public.perfiles(id) on delete cascade,   -- una sola subida con descuento por alumno
  stripe_coupon_id text not null unique,
  importe_centimos int not null check (importe_centimos > 0),
  usado boolean not null default false,
  creado_en timestamptz not null default now()
);

-- Renuncia al desistimiento (UE) marcada antes de ir a Stripe: se guarda con fecha (plan técnico §8.1, paso 1)
create table public.aceptaciones_pago (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  alumno_id uuid references public.perfiles(id) on delete set null,
  opcion text not null,
  texto_version text not null,              -- versión del texto del abogado que aceptó
  ip text,
  stripe_checkout_id text,
  fecha timestamptz not null default now()
);

alter table public.suscripciones     enable row level security;
alter table public.eventos_stripe    enable row level security;
alter table public.descuentos_subida enable row level security;
alter table public.aceptaciones_pago enable row level security;

create policy "mis suscripciones" on public.suscripciones for select using (alumno_id = (select auth.uid()) or public.es_admin());
create policy "admin lee eventos" on public.eventos_stripe for select using (public.es_admin());
create policy "admin lee descuentos" on public.descuentos_subida for select using (public.es_admin());
-- aceptaciones_pago: sin políticas (solo el servidor)

-- Precios de Stripe en ajustes (los IDs se rellenan al crear los productos en Stripe; null = no configurado todavía)
insert into public.ajustes (clave, valor) values ('precios', jsonb_build_object(
  'prueba', jsonb_build_object('club_mensual', null, 'club_anual', null, 'completo_unico', null, 'completo_2m', null, 'completo_3m', null, 'completo_4s', null, 'completo_8s', null),
  'real',   jsonb_build_object('club_mensual', null, 'club_anual', null, 'completo_unico', null, 'completo_2m', null, 'completo_3m', null, 'completo_4s', null, 'completo_8s', null)
)) on conflict (clave) do nothing;

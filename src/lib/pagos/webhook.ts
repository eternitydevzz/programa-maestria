// Qué hace cada evento de Stripe (plan técnico §8.1). La ruta /api/webhooks/stripe verifica la firma y llama aquí.
// Reglas: cada evento una sola vez (eventos_stripe), los de prueba nunca dan acceso real (livemode), y un evento
// más viejo que el último aplicado a esa suscripción no la cambia (llegan fuera de orden).
// Cambio frente al plan técnico: se usa el objeto que trae el evento (con su fecha) en vez de volver a pedirlo a
// Stripe; así se puede probar en local con eventos firmados y el orden se controla con event.created.
import "server-only";
import type Stripe from "stripe";
import { crearAlumno } from "@/lib/alumnos";
import { encolarEmail } from "@/lib/correo/enviar";
import { finCompleto } from "@/lib/pagos/fechas";
import { OPCIONES, esOpcion, type Opcion } from "@/lib/pagos/precios";
import { esReal, stripe } from "@/lib/stripe/cliente";
import { clienteAdmin } from "@/lib/supabase/admin";

type Resultado = "aplicado" | "ignorado";

async function mesesCompleto(): Promise<number> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "duracion_completo_meses").maybeSingle();
  return Number(data?.valor ?? 6);
}

async function perfilPorEmail(email: string) {
  const { data } = await clienteAdmin().from("perfiles").select("id, nombre, email, plan, estado, acceso_hasta, via_club").eq("email", email).maybeSingle();
  return data;
}

const fecha = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);
const subId = (s: string | Stripe.Subscription | null | undefined) => (typeof s === "string" ? s : (s?.id ?? null));

// Fin del periodo actual: en esta versión de la API vive en cada elemento de la suscripción
const finPeriodo = (sub: Stripe.Subscription) => fecha(Math.max(...sub.items.data.map((i) => i.current_period_end ?? 0)) || null);
const inicioPeriodo = (sub: Stripe.Subscription) => fecha(Math.min(...sub.items.data.map((i) => i.current_period_start ?? 0)) || null);

// Plazos: la suscripción pasa a un schedule con N cobros y se cancela sola al cobrar el último
async function crearPlazos(subscriptionId: string, o: Opcion): Promise<string> {
  const s = stripe();
  const schedule = await s.subscriptionSchedules.create({ from_subscription: subscriptionId });
  const fase = schedule.phases[0];
  await s.subscriptionSchedules.update(schedule.id, {
    end_behavior: "cancel",
    phases: [{
      items: fase.items.map((i) => ({ price: typeof i.price === "string" ? i.price : i.price.id, quantity: i.quantity ?? 1 })),
      start_date: fase.start_date,
      duration: { interval: o.intervalo!, interval_count: o.cuotas! },
    }],
  });
  return schedule.id;
}

// Fecha en que se cancela, o null. El portal de Stripe (API 2026-10-28) marca cancel_at con el fin del periodo y deja
// cancel_at_period_end en false; las versiones viejas usan cancel_at_period_end. Los plazos se cancelan solos con su
// schedule y no cuentan como «cancela al final».
export function fechaCancelacion(sub: Pick<Stripe.Subscription, "cancel_at" | "cancel_at_period_end">, fin: string | null, periodo: string): string | null {
  if (periodo === "plazos") return null;
  if (sub.cancel_at) return fecha(sub.cancel_at);
  return sub.cancel_at_period_end ? fin : null;
}

// Checkout de otra app de la misma cuenta de Stripe (sin metadata.opcion): no es nuestro y no se reintenta
export const esCheckoutAjeno = (sesion: Pick<Stripe.Checkout.Session, "metadata">) => !sesion.metadata?.opcion;

// checkout.session.completed: alumno nuevo, subida del Club al completo, renovación o paso del completo al Club
async function pagoCompletado(sesion: Stripe.Checkout.Session): Promise<Resultado> {
  if (esCheckoutAjeno(sesion)) return "ignorado";
  const opcion = sesion.metadata?.opcion;
  const email = (sesion.customer_details?.email ?? sesion.customer_email ?? "").toLowerCase();
  if (!esOpcion(opcion) || !email) throw new Error(`Checkout sin opción válida o sin email (${sesion.id})`);
  const o = OPCIONES[opcion];
  const admin = clienteAdmin();
  const ahora = new Date();
  const subscriptionId = subId(sesion.subscription);
  const customerId = typeof sesion.customer === "string" ? sesion.customer : (sesion.customer?.id ?? null);
  const yaExiste = await perfilPorEmail(email);
  const meses = await mesesCompleto();
  let alumnoId = yaExiste?.id as string | undefined;

  if (!yaExiste) {
    // Alumno nuevo: cuenta + email 1 (crear contraseña). En el completo, 6 meses desde el primer pago
    const nombre = (sesion.customer_details?.name ?? email.split("@")[0]).slice(0, 80).padEnd(2, " ");
    const r = await crearAlumno({
      nombre, email, whatsapp: null, plan: o.plan, origen: "stripe", fechaAlta: ahora,
      accesoHasta: o.plan === "completo" ? finCompleto({ accesoActual: null, ahora, meses }).toISOString() : null,
      enviarEmail: true, extra: { stripe_customer_id: customerId }, prueba: !sesion.livemode,
    });
    if (!r.ok) throw new Error(r.error.mensaje);
    alumnoId = r.datos.id;
  } else if (o.plan === "completo" && yaExiste.plan === "membresia") {
    // Sube del Club al completo: se cancela el Club sin prorrateo; fecha_alta no cambia (el drip sigue igual)
    const { data: club } = await admin.from("suscripciones").select("stripe_subscription_id").eq("alumno_id", yaExiste.id).eq("plan", "membresia").in("estado", ["active", "past_due", "trialing"]);
    for (const c of club ?? []) if (c.stripe_subscription_id) await stripe().subscriptions.cancel(c.stripe_subscription_id, { prorate: false });
    const hasta = finCompleto({ accesoActual: null, ahora, meses }).toISOString();
    await admin.from("perfiles").update({ plan: "completo", estado: "activo", acceso_hasta: hasta, stripe_customer_id: customerId }).eq("id", yaExiste.id);
    await admin.from("descuentos_subida").update({ usado: true }).eq("alumno_id", yaExiste.id);
    await encolarEmail(8, email, `8:${yaExiste.id}`, { nombre: yaExiste.nombre, accesoHasta: hasta });
  } else if (o.plan === "completo") {
    // Renueva el completo otros 6 meses (desde su fin si aún no ha acabado)
    const actual = yaExiste.acceso_hasta ? new Date(yaExiste.acceso_hasta) : null;
    await admin.from("perfiles").update({ estado: "activo", acceso_hasta: finCompleto({ accesoActual: actual, ahora, meses }).toISOString(), via_club: false }).eq("id", yaExiste.id);
  } else if (yaExiste.plan === "completo") {
    // Del completo al Club (sin descuento): sigue con todo lo del completo mientras pague el Club (decisión 64)
    await admin.from("perfiles").update({ via_club: true, acceso_hasta: null, estado: "activo" }).eq("id", yaExiste.id);
  } else {
    // Ya era del Club y vuelve a pagarlo (después de una baja)
    await admin.from("perfiles").update({ estado: "activo", acceso_hasta: null }).eq("id", yaExiste.id);
  }

  const schedule = o.periodo === "plazos" && subscriptionId ? await crearPlazos(subscriptionId, o) : null;
  // Periodo actual (sirve para calcular el descuento si después sube del Club al completo)
  const sub = subscriptionId ? await stripe().subscriptions.retrieve(subscriptionId) : null;
  await admin.from("suscripciones").upsert({
    alumno_id: alumnoId, stripe_checkout_id: sesion.id, stripe_subscription_id: subscriptionId, stripe_schedule_id: schedule,
    livemode: sesion.livemode, plan: o.plan, opcion: o.id, periodo: o.periodo, cuotas_total: o.cuotas ?? null,
    estado: subscriptionId ? "active" : "pagado", importe_centimos: sesion.amount_total ?? o.centimos,
    inicio_periodo: sub ? inicioPeriodo(sub) : ahora.toISOString(), fin_periodo: sub ? finPeriodo(sub) : null,
  }, { onConflict: "stripe_checkout_id" });
  return "aplicado";
}

async function suscripcionDe(subscriptionId: string | null) {
  if (!subscriptionId) return null;
  const { data } = await clienteAdmin()
    .from("suscripciones")
    .select("id, alumno_id, plan, periodo, cuotas_total, cuotas_pagadas, impago_desde, actualizado_en, perfiles(nombre, email, estado, plan)")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();
  return data as unknown as null | {
    id: string; alumno_id: string; plan: string; periodo: string; cuotas_total: number | null; cuotas_pagadas: number; impago_desde: string | null; actualizado_en: string;
    perfiles: { nombre: string; email: string; estado: string; plan: string };
  };
}

const subDeFactura = (f: Stripe.Invoice) => subId(f.parent?.subscription_details?.subscription ?? null);

// invoice.paid: una cuota más; si estaba en impago o pausado, vuelve a activo (email 6)
async function facturaPagada(f: Stripe.Invoice): Promise<Resultado> {
  const s = await suscripcionDe(subDeFactura(f));
  if (!s) return "ignorado"; // la primera factura llega antes que checkout.session.completed: la cuenta la hace este
  const admin = clienteAdmin();
  await admin.from("suscripciones").update({ cuotas_pagadas: s.cuotas_pagadas + 1, impago_desde: null, estado: "active" }).eq("id", s.id);
  if (s.perfiles.estado === "aviso_impago" || s.perfiles.estado === "pausado") {
    await admin.from("perfiles").update({ estado: "activo" }).eq("id", s.alumno_id);
    await encolarEmail(6, s.perfiles.email, `6:${f.id}`, { nombre: s.perfiles.nombre });
  }
  return "aplicado";
}

// invoice.payment_failed: el primer fallo pone la franja roja y el email 4; el cron corta al día siguiente
async function pagoFallido(f: Stripe.Invoice): Promise<Resultado> {
  const s = await suscripcionDe(subDeFactura(f));
  if (!s) return "ignorado";
  if (s.impago_desde) return "ignorado"; // ya avisado: Stripe sigue reintentando 7 días
  const admin = clienteAdmin();
  await admin.from("suscripciones").update({ impago_desde: new Date().toISOString(), estado: "past_due" }).eq("id", s.id);
  if (s.perfiles.estado === "activo" || s.perfiles.estado === "cancela_al_final") {
    await admin.from("perfiles").update({ estado: "aviso_impago" }).eq("id", s.alumno_id);
  }
  await encolarEmail(4, s.perfiles.email, `4:${f.id}`, { nombre: s.perfiles.nombre });
  return "aplicado";
}

// customer.subscription.updated: cancelar al final del periodo (email 17) o quitar la cancelación
async function suscripcionCambiada(sub: Stripe.Subscription, creado: number): Promise<Resultado> {
  const s = await suscripcionDe(sub.id);
  if (!s) return "ignorado";
  if (new Date(s.actualizado_en).getTime() > creado * 1000 + 1000) return "ignorado"; // evento viejo
  const admin = clienteAdmin();
  const fin = finPeriodo(sub);
  await admin.from("suscripciones").update({ estado: sub.status, inicio_periodo: inicioPeriodo(sub), fin_periodo: fin }).eq("id", s.id);
  const esClub = s.plan === "membresia";
  const cancela = fechaCancelacion(sub, fin, s.periodo);
  if (cancela && s.perfiles.estado !== "cancela_al_final") {
    await admin.from("perfiles").update({ estado: "cancela_al_final", ...(esClub ? { acceso_hasta: cancela } : {}) }).eq("id", s.alumno_id);
    await encolarEmail(17, s.perfiles.email, `17:${sub.id}:${cancela}`, { nombre: s.perfiles.nombre, accesoHasta: cancela });
  } else if (!cancela && s.perfiles.estado === "cancela_al_final") {
    await admin.from("perfiles").update({ estado: "activo", ...(esClub ? { acceso_hasta: null } : {}) }).eq("id", s.alumno_id);
  }
  return "aplicado";
}

// Qué pasa con el acceso al borrarse una suscripción. Fin de los plazos: nada (manda acceso_hasta). Por impago: se pausa
// ya. Cancelada al final del periodo: nada (ya tiene acceso_hasta y el cron la pausa ese día). Club cancelado AL MOMENTO
// (desde Stripe, no desde el portal): conserva el acceso hasta el fin del mes pagado (Cristian, 3 nov); antes se quedaba
// activo para siempre. Si subió al completo, el Club borrado no toca su acceso.
type SuscripcionBorrada = { plan: string; periodo: string; cuotas_total: number | null; cuotas_pagadas: number; impago_desde: string | null; perfiles: { plan: string; estado: string } };
export function accesoAlBorrar(s: SuscripcionBorrada, motivo: string | null | undefined, fin: string | null): null | { pausar: true } | { accesoHasta: string } {
  if (s.periodo === "plazos" && s.cuotas_total !== null && s.cuotas_pagadas >= s.cuotas_total) return null;
  if (s.impago_desde || motivo === "payment_failed") return { pausar: true };
  if (s.plan === "membresia" && s.perfiles.plan === "membresia" && s.perfiles.estado === "activo") return fin ? { accesoHasta: fin } : { pausar: true };
  return null;
}

// customer.subscription.deleted: ver accesoAlBorrar
async function suscripcionBorrada(sub: Stripe.Subscription): Promise<Resultado> {
  const s = await suscripcionDe(sub.id);
  if (!s) return "ignorado";
  const admin = clienteAdmin();
  await admin.from("suscripciones").update({ estado: "canceled" }).eq("id", s.id);
  const accion = accesoAlBorrar(s, sub.cancellation_details?.reason, finPeriodo(sub));
  if (accion && "pausar" in accion) {
    await admin.from("perfiles").update({ estado: "pausado" }).eq("id", s.alumno_id).neq("estado", "baja");
  } else if (accion) {
    // Como «cancelar al final» del portal: el cron la pausa al llegar acceso_hasta, y el email 17 le dice hasta cuándo
    await admin.from("perfiles").update({ estado: "cancela_al_final", acceso_hasta: accion.accesoHasta }).eq("id", s.alumno_id).eq("estado", "activo");
    await encolarEmail(17, s.perfiles.email, `17:${sub.id}:${accion.accesoHasta}`, { nombre: s.perfiles.nombre, accesoHasta: accion.accesoHasta });
  }
  return "aplicado";
}

export async function procesarEvento(evento: Stripe.Event): Promise<{ resultado: Resultado; motivo?: string }> {
  const admin = clienteAdmin();
  // Pruebas y real en la misma base de datos: un evento de prueba en producción (o al revés) no hace nada
  if (evento.livemode !== esReal()) {
    await admin.from("eventos_stripe").upsert({ id: evento.id, tipo: evento.type, livemode: evento.livemode, datos: evento.data.object as object, resultado: "ignorado", error: "livemode de otro entorno" }, { onConflict: "id", ignoreDuplicates: true });
    return { resultado: "ignorado", motivo: "livemode" };
  }
  // Cada evento una vez: si ya estaba, la segunda llegada no hace nada
  const { data: nuevo } = await admin.from("eventos_stripe")
    .upsert({ id: evento.id, tipo: evento.type, livemode: evento.livemode, datos: evento.data.object as object }, { onConflict: "id", ignoreDuplicates: true })
    .select("id").maybeSingle();
  if (!nuevo) {
    // Ya estaba: si se aplicó o se ignoró, no se repite; si dio error, el reintento de Stripe lo vuelve a procesar
    const { data: previo } = await admin.from("eventos_stripe").select("resultado").eq("id", evento.id).maybeSingle();
    if (previo?.resultado !== "error") return { resultado: "ignorado", motivo: "repetido" };
  }

  try {
    let resultado: Resultado = "ignorado";
    switch (evento.type) {
      case "checkout.session.completed": resultado = await pagoCompletado(evento.data.object); break;
      case "invoice.paid": resultado = await facturaPagada(evento.data.object); break;
      case "invoice.payment_failed": resultado = await pagoFallido(evento.data.object); break;
      case "customer.subscription.updated": resultado = await suscripcionCambiada(evento.data.object, evento.created); break;
      case "customer.subscription.deleted": resultado = await suscripcionBorrada(evento.data.object); break;
    }
    await admin.from("eventos_stripe").update({ resultado }).eq("id", evento.id);
    return { resultado };
  } catch (e) {
    // Queda en «error» (se ve en el panel y salta la alerta); la ruta responde 500 para que Stripe reintente
    await admin.from("eventos_stripe").update({ resultado: "error", error: String((e as Error).message).slice(0, 500) }).eq("id", evento.id);
    throw e;
  }
}

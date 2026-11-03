// Prueba de los pagos en LOCAL (Fase 1B): manda eventos de Stripe firmados al webhook de la app y comprueba la
// base de datos después de cada uno. Usa stripe-mock para las llamadas que la app hace a Stripe.
// Uso: (app en http://localhost:3000, Supabase local y stripe-mock arrancados)
//   node --env-file=.env.local scripts/probar-webhooks.mjs
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const SITIO = "http://localhost:3000";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(process.env.SUPABASE_URL ?? "")) throw new Error("Solo en local");
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const stripe = new Stripe("sk_test_123");
const secreto = process.env.STRIPE_WEBHOOK_SECRET;
const t = Date.now();
let n = 0;
const fallos = [];

const ok = (cond, nombre) => { n++; if (!cond) fallos.push(nombre); console.log(`${cond ? "✓" : "✗"} ${nombre}`); };
const ahora = () => Math.floor(Date.now() / 1000);

async function enviar(tipo, objeto, { livemode = false, id = `evt_${tipo}_${t}_${Math.random().toString(36).slice(2)}`, firma = true } = {}) {
  const cuerpo = JSON.stringify({ id, object: "event", type: tipo, livemode, created: ahora(), api_version: "2026-10-28.endive", data: { object: objeto } });
  const cabecera = firma ? stripe.webhooks.generateTestHeaderString({ payload: cuerpo, secret: secreto }) : "t=1,v1=firma-falsa";
  const res = await fetch(`${SITIO}/api/webhooks/stripe`, { method: "POST", headers: { "stripe-signature": cabecera, "content-type": "application/json" }, body: cuerpo });
  return { status: res.status, cuerpo: await res.json().catch(() => null), id };
}
const perfil = async (email) => (await db.from("perfiles").select("id, plan, estado, origen, acceso_hasta, fecha_alta, via_club").eq("email", email).maybeSingle()).data;
const emails = async (email, tipo) => (await db.from("emails_salida").select("id").eq("para", email).eq("tipo", tipo)).data?.length ?? 0;
const cron = (tarea) => fetch(`${SITIO}/api/cron/${tarea}`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }).then((r) => r.json());

const sesion = (o) => ({ object: "checkout.session", livemode: false, amount_total: o.importe, customer: `cus_${o.clave}`, customer_details: { email: o.email, name: o.nombre }, subscription: o.sub ?? null, metadata: { opcion: o.opcion, alumno_id: o.alumnoId ?? "", sube_de_plan: String(Boolean(o.sube)) }, id: `cs_${o.clave}_${t}` });

// A · Alumno nuevo del Club (mensual)
const club = { email: `pago-club-${t}@test.dev`, nombre: "Pago Club", opcion: "club_mensual", importe: 4700, sub: `sub_club_${t}`, clave: `club${t}` };
let r = await enviar("checkout.session.completed", sesion(club));
let p = await perfil(club.email);
ok(r.status === 200 && p?.plan === "membresia" && p.origen === "stripe" && p.estado === "activo" && p.acceso_hasta === null, "A · pago del Club crea la cuenta (Club, origen stripe, sin fecha de fin)");
const { data: susClub } = await db.from("suscripciones").select("estado, periodo, importe_centimos").eq("stripe_subscription_id", club.sub).maybeSingle();
ok(susClub?.periodo === "mensual" && susClub.importe_centimos === 4700, "A · guarda la suscripción mensual de $47");

// B · El mismo evento otra vez no hace nada
const repetido = await enviar("checkout.session.completed", sesion(club), { id: r.id });
ok(repetido.cuerpo?.datos?.motivo === "repetido", "B · un evento repetido se ignora");

// C · Un evento de dinero real en el entorno de prueba no da acceso
const real = { ...club, email: `real-${t}@test.dev`, clave: `real${t}`, sub: `sub_real_${t}` };
r = await enviar("checkout.session.completed", { ...sesion(real), livemode: true }, { livemode: true });
ok(r.cuerpo?.datos?.motivo === "livemode" && !(await perfil(real.email)), "C · un evento real (livemode) se ignora en prueba");

// D · Primer pago fallido: franja roja + email 4
const factura = (sub, idf) => ({ object: "invoice", id: idf, livemode: false, parent: { type: "subscription_details", subscription_details: { subscription: sub } } });
r = await enviar("invoice.payment_failed", factura(club.sub, `in_fallo_${t}`));
p = await perfil(club.email);
ok(p?.estado === "aviso_impago" && (await emails(club.email, 4)) === 1, "D · pago fallido → aviso de impago y email 4");

// E · Al día siguiente sin pagar, el cron lo pausa (email 5)
await db.from("suscripciones").update({ impago_desde: new Date(Date.now() - 26 * 3600e3).toISOString() }).eq("stripe_subscription_id", club.sub);
const c = await cron("accesos");
p = await perfil(club.email);
ok(c.ok && p?.estado === "pausado" && (await emails(club.email, 5)) === 1, "E · un día después, el cron pausa el acceso y manda el email 5");

// F · Paga dentro de los 7 días de reintentos: vuelve a activo (email 6)
r = await enviar("invoice.paid", factura(club.sub, `in_pago_${t}`));
p = await perfil(club.email);
ok(p?.estado === "activo" && (await emails(club.email, 6)) === 1, "F · paga después del corte → activo y email 6");

// G · Cancela al final del periodo: sigue entrando hasta esa fecha (email 17)
const finPeriodo = ahora() + 20 * 86400;
const suscripcion = (sub, cancela, extra = {}) => ({ object: "subscription", id: sub, livemode: false, status: "active", cancel_at_period_end: cancela, items: { data: [{ current_period_start: ahora() - 10 * 86400, current_period_end: finPeriodo }] }, ...extra });
await new Promise((x) => setTimeout(x, 1100));
r = await enviar("customer.subscription.updated", suscripcion(club.sub, true));
p = await perfil(club.email);
ok(p?.estado === "cancela_al_final" && Math.abs(new Date(p.acceso_hasta).getTime() / 1000 - finPeriodo) < 2 && (await emails(club.email, 17)) === 1, "G · cancela → «cancela al final» con acceso hasta el fin del periodo y email 17");

// G2 · Quita la cancelación en el portal: vuelve a activo y sin fecha de fin
await new Promise((x) => setTimeout(x, 1100));
r = await enviar("customer.subscription.updated", suscripcion(club.sub, false, { cancel_at: null }));
p = await perfil(club.email);
ok(p?.estado === "activo" && p.acceso_hasta === null, "G2 · quita la cancelación → activo y sin fecha de fin");

// G3 · Cancela desde el portal con la API nueva (cancel_at = fin del periodo y cancel_at_period_end false; prueba 4.6.5 de José)
await new Promise((x) => setTimeout(x, 1100));
r = await enviar("customer.subscription.updated", suscripcion(club.sub, false, { cancel_at: finPeriodo }));
p = await perfil(club.email);
ok(p?.estado === "cancela_al_final" && Math.abs(new Date(p.acceso_hasta).getTime() / 1000 - finPeriodo) < 2 && (await emails(club.email, 17)) === 1, "G3 · cancel_at del portal → «cancela al final» (el email 17 no se repite para la misma fecha)");

// G4 · Pago de otra app de la misma cuenta de Stripe (sin metadata.opcion): 200 e ignorado, sin cuenta nueva
const ajeno = { ...sesion({ ...club, email: `ajeno-${t}@test.dev`, clave: `ajeno${t}` }), metadata: {} };
r = await enviar("checkout.session.completed", ajeno);
ok(r.status === 200 && r.cuerpo?.datos?.resultado === "ignorado" && !(await perfil(`ajeno-${t}@test.dev`)), "G4 · checkout de otra app → ignorado (200), sin cuenta");

// G5 · Pago en modo prueba con un email real (como hizo José): la cuenta queda de prueba y no va a GHL
const real2 = { email: `pago-real-${t}@example.com`, nombre: "Pago Real", opcion: "club_mensual", importe: 4700, sub: `sub_real2_${t}`, clave: `real2${t}` };
r = await enviar("checkout.session.completed", sesion(real2));
const pr = (await db.from("perfiles").select("es_prueba").eq("email", real2.email).maybeSingle()).data;
const ghl = (await db.from("eventos_ghl").select("id").eq("datos->>email", real2.email)).data?.length ?? 0;
ok(r.status === 200 && pr?.es_prueba === true && ghl === 0, "G5 · pago de prueba con email real → es_prueba y sin aviso a GHL");

// H · Programa completo a 3 plazos: cuenta con 6 meses y schedule de 3 cuotas
const plazos = { email: `pago-plazos-${t}@test.dev`, nombre: "Pago Plazos", opcion: "completo_3m", importe: 70000, sub: `sub_plazos_${t}`, clave: `plazos${t}` };
r = await enviar("checkout.session.completed", sesion(plazos));
p = await perfil(plazos.email);
const { data: susPlazos } = await db.from("suscripciones").select("cuotas_total, stripe_schedule_id, periodo").eq("stripe_subscription_id", plazos.sub).maybeSingle();
const meses = p?.acceso_hasta ? (new Date(p.acceso_hasta) - new Date(p.fecha_alta)) / (30.44 * 86400e3) : 0;
ok(p?.plan === "completo" && meses > 5.9 && meses < 6.1 && susPlazos?.cuotas_total === 3 && Boolean(susPlazos.stripe_schedule_id), "H · 3 plazos → completo 6 meses y schedule de 3 cuotas creado");

// I · Al pagar las 3 cuotas Stripe cancela la suscripción: el acceso sigue (manda acceso_hasta)
for (let i = 0; i < 3; i++) await enviar("invoice.paid", factura(plazos.sub, `in_plazo${i}_${t}`));
r = await enviar("customer.subscription.deleted", suscripcion(plazos.sub, false, { status: "canceled" }));
p = await perfil(plazos.email);
ok(p?.estado === "activo", "I · fin de los plazos pagados → sigue activo hasta su fecha de fin");

// J · Sube del Club al completo (pago único): plan completo, fecha_alta igual, email 8
const deClub = { email: `sube-${t}@test.dev`, nombre: "Sube Plan", opcion: "club_mensual", importe: 4700, sub: `sub_sube_${t}`, clave: `sube${t}` };
await enviar("checkout.session.completed", sesion(deClub));
const antes = await perfil(deClub.email);
await new Promise((x) => setTimeout(x, 1100));
r = await enviar("checkout.session.completed", sesion({ ...deClub, opcion: "completo_unico", importe: 199700 - 4700, sub: null, clave: `sube2${t}`, alumnoId: antes.id, sube: true }));
p = await perfil(deClub.email);
ok(p?.plan === "completo" && p.fecha_alta === antes.fecha_alta && Boolean(p.acceso_hasta) && (await emails(deClub.email, 8)) === 1, "J · sube al completo: plan completo, mismo fecha_alta (el drip sigue) y email 8");

// M · El Club se cancela AL MOMENTO desde Stripe (no desde el portal): conserva el acceso hasta el fin del mes pagado y
// email 17; el cron lo pausa ese día (3 nov: antes se quedaba activo para siempre)
const alMomento = { email: `cancela-ya-${t}@test.dev`, nombre: "Cancela Ya", opcion: "club_mensual", importe: 4700, sub: `sub_ya_${t}`, clave: `ya${t}` };
await enviar("checkout.session.completed", sesion(alMomento));
r = await enviar("customer.subscription.deleted", suscripcion(alMomento.sub, false, { status: "canceled", cancellation_details: { reason: "cancellation_requested" } }));
p = await perfil(alMomento.email);
ok(p?.estado === "cancela_al_final" && Math.abs(new Date(p.acceso_hasta).getTime() / 1000 - finPeriodo) < 2 && (await emails(alMomento.email, 17)) === 1, "M · Club cancelado al momento → acceso hasta el fin del mes pagado y email 17");
await db.from("perfiles").update({ acceso_hasta: new Date(Date.now() - 60e3).toISOString() }).eq("email", alMomento.email);
await cron("accesos");
p = await perfil(alMomento.email);
ok(p?.estado === "pausado", "M · llegado ese día, el cron lo pausa");

// N · Al subir al completo, Stripe borra la suscripción del Club: el acceso del completo no se toca
const accesoCompleto = (await perfil(deClub.email)).acceso_hasta;
r = await enviar("customer.subscription.deleted", suscripcion(deClub.sub, false, { status: "canceled", cancellation_details: { reason: "cancellation_requested" } }));
p = await perfil(deClub.email);
ok(p?.estado === "activo" && p.plan === "completo" && p.acceso_hasta === accesoCompleto, "N · Club borrado al subir al completo → sigue activo con su fecha del completo");

// K · Firma mala → 400
r = await enviar("invoice.paid", factura(club.sub, `in_x_${t}`), { firma: false });
ok(r.status === 400, "K · un webhook sin firma válida da 400");

// L · Cron sin el secreto → 401
const sinSecreto = await fetch(`${SITIO}/api/cron/accesos`);
ok(sinSecreto.status === 401, "L · un cron sin CRON_SECRET da 401");

console.log(`\n${n - fallos.length} de ${n} comprobaciones OK`);
if (fallos.length) process.exit(1);

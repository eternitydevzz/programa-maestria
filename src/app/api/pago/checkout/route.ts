// Ir a pagar (plan técnico §8.1): comprueba la casilla de renuncia al desistimiento y la guarda con fecha, busca o crea
// el cliente de Stripe, calcula el descuento si sube del Club al completo (cupón de un solo uso, una vez por alumno)
// y crea la sesión de Checkout. La tarjeta solo la ve Stripe.
import { headers } from "next/headers";
import type Stripe from "stripe";
import { z } from "zod";
import { usuarioActual } from "@/lib/dal";
import { entorno } from "@/lib/entorno";
import { descuentoSubida } from "@/lib/pagos/fechas";
import { mismoOrigen } from "@/lib/pagos/origen";
import { OPCIONES, VERSION_TEXTO_DESISTIMIENTO, esOpcion } from "@/lib/pagos/precios";
import { idPrecio, stripe } from "@/lib/stripe/cliente";
import { clienteAdmin } from "@/lib/supabase/admin";
import * as v from "@/lib/validacion";

const entrada = z.object({
  opcion: z.string().refine(esOpcion, "Forma de pago no válida"),
  email: v.email.optional(),
  desistimiento: z.literal(true, "Marca la casilla para continuar"),
  terminos: z.literal(true, "Acepta los Términos y la Privacidad para continuar"),
});

const error = (codigo: string, mensaje: string, status: number) => Response.json({ ok: false, error: { codigo, mensaje } }, { status });

export async function POST(req: Request): Promise<Response> {
  if (!mismoOrigen(req)) return error("origen", "Petición no permitida.", 403);
  const datos = entrada.safeParse(await req.json().catch(() => null));
  if (!datos.success) return error("datos", datos.error.issues[0]?.message ?? "Revisa los datos.", 400);
  if (!entorno().STRIPE_SECRET_KEY) return error("sin_stripe", "Los pagos todavía no están activados.", 503);

  const o = OPCIONES[datos.data.opcion as keyof typeof OPCIONES];
  const precio = await idPrecio(o.id);
  if (!precio) return error("sin_precio", "Esta forma de pago todavía no está disponible.", 503);

  const yo = await usuarioActual();
  const email = yo?.email ?? datos.data.email;
  if (!email) return error("datos", "Escribe tu email.", 400);
  const admin = clienteAdmin();
  const s = stripe();
  const { SITE_URL } = entorno();

  // Cliente de Stripe: el que ya tiene, o uno nuevo con su email
  let customer: string | undefined;
  if (yo) {
    const { data: p } = await admin.from("perfiles").select("stripe_customer_id").eq("id", yo.id).single();
    customer = p?.stripe_customer_id ?? undefined;
    if (!customer) {
      customer = (await s.customers.create({ email, name: yo.nombre, metadata: { alumno_id: yo.id, entorno: SITE_URL } })).id;
      await admin.from("perfiles").update({ stripe_customer_id: customer }).eq("id", yo.id);
    }
  }

  // Sube del Club al completo: descuento del último mes (o de la parte del año sin usar), una sola vez por alumno
  const subeDePlan = yo?.plan === "membresia" && o.plan === "completo";
  let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
  if (subeDePlan && yo) {
    const { data: previo } = await admin.from("descuentos_subida").select("stripe_coupon_id, usado").eq("alumno_id", yo.id).maybeSingle();
    if (previo && !previo.usado) discounts = [{ coupon: previo.stripe_coupon_id }];
    if (!previo) {
      const { data: club } = await admin.from("suscripciones").select("periodo, importe_centimos, inicio_periodo, fin_periodo")
        .eq("alumno_id", yo.id).eq("plan", "membresia").in("estado", ["active", "past_due"]).order("creado_en", { ascending: false }).limit(1).maybeSingle();
      const centimos = club && club.importe_centimos && club.inicio_periodo && club.fin_periodo
        ? descuentoSubida({ periodo: club.periodo as "mensual" | "anual", pagadoCentimos: club.importe_centimos, inicio: new Date(club.inicio_periodo), fin: new Date(club.fin_periodo), ahora: new Date() })
        : 0;
      if (centimos > 0) {
        // Clave de idempotencia: dos clics a la vez crean un solo cupón; la tabla (una fila por alumno) impide un segundo
        const cupon = await s.coupons.create({ amount_off: centimos, currency: "usd", duration: "once", max_redemptions: 1, name: "Descuento por tu Club", metadata: { alumno_id: yo.id } }, { idempotencyKey: `subida-${yo.id}` });
        const { error: e } = await admin.from("descuentos_subida").insert({ alumno_id: yo.id, stripe_coupon_id: cupon.id, importe_centimos: centimos });
        if (!e) discounts = [{ coupon: cupon.id }];
      }
    }
  }

  const metadata = { opcion: o.id, alumno_id: yo?.id ?? "", sube_de_plan: String(subeDePlan) };
  const sesion = await s.checkout.sessions.create({
    mode: o.periodo === "unico" ? "payment" : "subscription",
    line_items: [{ price: precio, quantity: 1 }],
    ...(customer ? { customer } : { customer_email: email }),
    ...(o.periodo === "unico" && !customer ? { customer_creation: "always" as const } : {}),
    ...(discounts ? { discounts } : {}),
    metadata,
    ...(o.periodo !== "unico" ? { subscription_data: { metadata } } : {}),
    success_url: `${SITE_URL}/pago-hecho?s={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/planes`,
    locale: "es",
    // Recordatorio en la página de Stripe de lo que aceptó en /planes (textos legales, Cristian 1 nov)
    custom_text: { submit: { message: `Al pagar aceptas los Términos y la Privacidad de Código Maestria (AdaptWaves LLC) y renuncias al derecho de desistimiento: el acceso empieza ya. Reembolsos: en el Club no hay; en el programa completo, los de su contrato (14 días de prueba). ${SITE_URL}/terminos` } },
  });

  const h = await headers();
  await admin.from("aceptaciones_pago").insert({
    email, alumno_id: yo?.id ?? null, opcion: o.id, texto_version: VERSION_TEXTO_DESISTIMIENTO,
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null, stripe_checkout_id: sesion.id,
  });
  return Response.json({ ok: true, datos: { url: sesion.url } });
}

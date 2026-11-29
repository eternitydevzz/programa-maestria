"use server";
// Panel → Alumnos → ficha (plan §8.3, técnico §7): pausar, reactivar, dar de baja, cambiar plan, fecha de fin y fecha de
// alta, reenviar el acceso y aprobar o rechazar que se borren sus datos. Solo el admin (el revisor solo lee). Escriben con
// la sesión del admin (RLS «admin edita») salvo Auth (clave del servidor, después de exigir admin). Todo queda en auditoria.
// Sacar del equipo de GitHub al pausar o dar de baja: Fase C (Cristian, 31 oct).
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { finDelDiaNY, inicioDelDiaNY } from "@/lib/horario";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { entorno } from "@/lib/entorno";
import { esquemaCorregirPrograma, trasCorregirPrograma } from "@/lib/onboarding/estado";
import { fallo, type Resultado } from "@/lib/validacion";

// Corregir Grupal ↔ VIP (Jose, 27 nov: lo elige el alumno en «Antes de empezar»; si no cuadra, el equipo lo corrige).
// Si el contrato vigente es del otro programa, deja de valer: el firmado se conserva y se le pide firmar el correcto.
export async function corregirPrograma(alumno: string, programa: string): Promise<Resultado<{ aviso?: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("permiso", "Solo el admin puede corregir el programa.");
  const d = esquemaCorregirPrograma.safeParse({ alumno, programa });
  if (!d.success) return fallo("datos", "Programa no válido.");
  const admin = clienteAdmin();
  const { data: ob } = await admin.from("onboarding").select("programa").eq("alumno_id", d.data.alumno).maybeSingle();
  if (!ob) return fallo("sin_datos", "Este alumno todavía no ha rellenado sus datos.");
  const { data: vigente } = await admin.from("contratos").select("programa").eq("alumno_id", d.data.alumno).eq("vigente", true).maybeSingle();
  const { error } = await admin.from("onboarding").update({ programa: d.data.programa }).eq("alumno_id", d.data.alumno);
  if (error) return fallo("error", "No se pudo guardar. Inténtalo de nuevo.");
  const { desactivarContrato } = trasCorregirPrograma(d.data.programa, vigente as { programa: "grupal" | "vip" } | null);
  if (desactivarContrato) await admin.from("contratos").update({ vigente: false }).eq("alumno_id", d.data.alumno).eq("vigente", true);
  await admin.from("auditoria").insert({ quien: yo.id, accion: "alumno_corregir_programa", objeto: `perfil:${d.data.alumno}`,
    antes: { programa: ob.programa }, despues: { programa: d.data.programa, contrato_anulado: desactivarContrato } });
  revalidatePath("/admin/alumnos");
  return { ok: true, datos: { aviso: desactivarContrato ? "Corregido. Tendrá que firmar el contrato correcto la próxima vez que entre." : "Corregido." } };
}

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida");

const ACCIONES = {
  pausar: z.object({}),
  reactivar: z.object({}),
  baja: z.object({}),
  plan: z.object({ plan: z.enum(["membresia", "completo"]) }),
  fin: z.object({ hasta: fecha.nullable() }),        // null = sin fecha de fin
  alta: z.object({ desde: fecha }),
  emails: z.object({ enviar: z.boolean() }),        // interruptor «Enviarle emails» (Cristian, 1 nov): no = email_rebota
} as const;
export type AccionFicha = keyof typeof ACCIONES;

type Cambio = { estado?: string; plan?: string; acceso_hasta?: string | null; fecha_alta?: string; email_rebota?: boolean };

function cambioDe(accion: AccionFicha, d: Record<string, unknown>): Cambio {
  switch (accion) {
    case "pausar": return { estado: "pausado" };
    case "reactivar": return { estado: "activo" };
    case "baja": return { estado: "baja" };
    case "plan": return { plan: d.plan as string };
    case "fin": return { acceso_hasta: d.hasta ? finDelDiaNY(d.hasta as string).toISOString() : null };
    case "alta": return { fecha_alta: inicioDelDiaNY(d.desde as string).toISOString() };
    case "emails": return { email_rebota: !d.enviar };
  }
}

export async function cambiarAlumno(id: string, accion: AccionFicha, valores: Record<string, unknown> = {}): Promise<Resultado<{ aviso?: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar a un alumno.");
  if (!z.uuid().safeParse(id).success || !(accion in ACCIONES)) return fallo("datos", "Acción no válida.");
  const datos = ACCIONES[accion].safeParse(valores);
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");

  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("perfiles").select("id, rol, plan, estado, acceso_hasta, fecha_alta, email_rebota").eq("id", id).maybeSingle();
  if (!antes || antes.rol !== "alumno") return fallo("no_existe", "Ese alumno no existe.");
  const cambio = cambioDe(accion, datos.data);
  const { error } = await supabase.from("perfiles").update(cambio).eq("id", id);
  if (error) return fallo("error", "No se ha podido guardar el cambio.");

  // Cambiar el plan aquí no toca Stripe (plan §8.3): si tiene una suscripción que sigue cobrando, se avisa
  let aviso: string | undefined;
  if (accion === "plan" || accion === "baja") {
    const { data: subs } = await supabase.from("suscripciones").select("id").eq("alumno_id", id).in("estado", ["active", "past_due", "trialing"]);
    if (subs?.length) aviso = "Tiene una suscripción activa en Stripe: cancélala en Stripe.";
  }
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: `alumno_${accion}`, objeto: `perfil:${id}`, antes, despues: cambio });
  revalidatePath("/admin/alumnos");
  return { ok: true, datos: { aviso } };
}

// Reenviar el acceso: el email de recuperar contraseña (2), que lleva a crear una nueva
export async function reenviarAcceso(id: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede reenviar el acceso.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Alumno no válido.");
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("perfiles").select("email").eq("id", id).maybeSingle();
  if (!p) return fallo("no_existe", "Ese alumno no existe.");
  const { error } = await supabase.auth.resetPasswordForEmail(p.email, { redirectTo: `${entorno().SITE_URL}/crear-clave` });
  if (error) return fallo("error", "No se ha podido enviar el email de acceso.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "reenviar_acceso", objeto: `perfil:${id}` });
  return { ok: true, datos: undefined };
}

// Enlace de acceso para mandar por WhatsApp (Cristian, 11 nov): entra sin contraseña, un solo uso, caduca como el email
// de crear contraseña (otp_expiry). Lleva a /auth/entrar (botón «Entrar») para que la vista previa de WhatsApp no lo gaste
export async function enlaceAcceso(id: string): Promise<Resultado<{ url: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede crear el enlace de acceso.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Alumno no válido.");
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("perfiles").select("email").eq("id", id).maybeSingle();
  if (!p) return fallo("no_existe", "Ese alumno no existe.");
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: p.email });
  if (error || !data.properties?.hashed_token) return fallo("error", "No se ha podido crear el enlace.");
  await admin.from("auditoria").insert({ quien: yo.id, accion: "enlace_acceso", objeto: `perfil:${id}` });
  return { ok: true, datos: { url: `${entorno().SITE_URL}/auth/entrar?t=${encodeURIComponent(data.properties.hashed_token)}` } };
}

// Petición de borrar los datos (§16; Cristian, 31 oct): el admin la aprueba (se borra la cuenta y, en cascada, todo lo
// suyo; los pagos se quedan en Stripe) o la rechaza. Si tiene una suscripción que sigue cobrando, no se borra: antes,
// cancelarla en Stripe
export async function revisarBorrado(id: string, aprobar: boolean): Promise<Resultado<{ aviso?: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede revisar un borrado.");
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Petición no válida.");
  const supabase = await clienteServidor();
  const { data: pedido } = await supabase.from("borrados_pedidos").select("id, alumno_id, estado").eq("id", id).maybeSingle();
  if (!pedido || pedido.estado !== "pendiente") return fallo("no_existe", "Esa petición ya no está pendiente.");
  if (!aprobar) {
    await supabase.from("borrados_pedidos").update({ estado: "rechazado", revisado_por: yo.id, revisado_en: new Date().toISOString() }).eq("id", id);
    await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "borrado_rechazado", objeto: `perfil:${pedido.alumno_id}` });
    revalidatePath("/admin/alumnos");
    return { ok: true, datos: {} };
  }
  const { data: subs } = await supabase.from("suscripciones").select("id").eq("alumno_id", pedido.alumno_id).in("estado", ["active", "past_due", "trialing"]);
  if (subs?.length) return fallo("stripe", "Tiene una suscripción activa en Stripe: cancélala en Stripe y vuelve a aprobar el borrado.");
  // Lo que queda fuera de la cascada también se limpia (§16): en auditoria, el antes/después de esa persona; en la cola
  // de emails, su dirección y los datos; su solicitud de acceso, si la hubo. Luego la cuenta (y en cascada, todo lo suyo)
  const admin = clienteAdmin();
  const { data: p } = await admin.from("perfiles").select("email").eq("id", pedido.alumno_id).maybeSingle();
  const borrado = { datos: "borrados" };
  await admin.from("auditoria").update({ antes: null, despues: borrado }).eq("objeto", `perfil:${pedido.alumno_id}`);
  await admin.from("auditoria").update({ despues: borrado }).eq("accion", "aprobar_solicitud").eq("despues->>alumno", pedido.alumno_id);
  if (p?.email) {
    const huella = createHash("sha256").update(p.email.toLowerCase()).digest("hex").slice(0, 12);
    await admin.from("emails_salida").update({ para: `borrado-${huella}`, datos: {} }).eq("para", p.email);
    await admin.from("solicitudes").update({ nombre: "Borrado", email: `borrado-${huella}@borrado.invalid`, whatsapp: null, respuestas: {} }).ilike("email", p.email);
  }
  await admin.from("auditoria").insert({ quien: yo.id, accion: "borrado_aprobado", objeto: `perfil:${pedido.alumno_id}` });
  const { error } = await admin.auth.admin.deleteUser(pedido.alumno_id);
  if (error) return fallo("error", "No se ha podido borrar la cuenta.");
  revalidatePath("/admin/alumnos");
  return { ok: true, datos: { aviso: "Cuenta y datos borrados. Los pagos siguen en Stripe por obligación contable." } };
}

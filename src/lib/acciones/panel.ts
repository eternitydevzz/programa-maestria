"use server";
// Acciones del panel de la Fase 1 (plan técnico §7): aprobar o rechazar solicitudes y alta a mano.
// Usan la clave secreta (se saltan RLS): por eso exigen admin en su primera línea (plan técnico §9).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { crearAlumno } from "@/lib/alumnos";
import { encolarEmail } from "@/lib/correo/enviar";
import { perfilParaAccion } from "@/lib/dal";
import { finDelDiaNY, inicioDelDiaNY } from "@/lib/horario";
import { clienteAdmin } from "@/lib/supabase/admin";
import * as v from "@/lib/validacion";
import { fallo, type Resultado } from "@/lib/validacion";

const plan = z.enum(["membresia", "completo"]);
const fechaOpcional = z
  .string()
  .trim()
  .transform((f) => (f === "" ? null : f))
  .refine((f) => f === null || /^\d{4}-\d{2}-\d{2}$/.test(f), "Fecha no válida");

// Fin de acceso: la fecha elegida (a las 23:59 de Nueva York) o, en el completo, 6 meses (Ajustes) desde el alta
async function finDeAcceso(p: "membresia" | "completo", fecha: string | null, desde: Date): Promise<string | null> {
  if (fecha) return finDelDiaNY(fecha).toISOString();
  if (p !== "completo") return null;
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "duracion_completo_meses").maybeSingle();
  const meses = Number(data?.valor ?? 6);
  const fin = new Date(desde);
  fin.setMonth(fin.getMonth() + meses);
  return fin.toISOString();
}

const esquemaAprobar = z.object({ ids: z.array(z.uuid()).min(1).max(50), plan, acceso_hasta: fechaOpcional });

export async function aprobarSolicitudes(_: unknown, form: FormData): Promise<Resultado<{ aprobadas: number; errores: string[] }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede aprobar solicitudes.");
  const datos = esquemaAprobar.safeParse({ ids: form.getAll("ids"), plan: form.get("plan"), acceso_hasta: form.get("acceso_hasta") ?? "" });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Elige al menos una solicitud y el plan.");
  const admin = clienteAdmin();
  const { data: solicitudes } = await admin.from("solicitudes").select("id, nombre, email, whatsapp, estado").in("id", datos.data.ids).eq("estado", "pendiente");
  let aprobadas = 0;
  const errores: string[] = [];
  for (const s of solicitudes ?? []) {
    const ahora = new Date();
    const r = await crearAlumno({
      nombre: s.nombre, email: s.email, whatsapp: s.whatsapp, plan: datos.data.plan, origen: "solicitud",
      fechaAlta: ahora, accesoHasta: await finDeAcceso(datos.data.plan, datos.data.acceso_hasta, ahora), enviarEmail: true,
    });
    if (!r.ok) {
      errores.push(r.error.mensaje);
      continue;
    }
    await admin.from("solicitudes").update({ estado: "aprobada", plan_asignado: datos.data.plan, revisada_por: yo.id, revisada_en: ahora.toISOString() }).eq("id", s.id);
    await admin.from("auditoria").insert({ quien: yo.id, accion: "aprobar_solicitud", objeto: `solicitud:${s.id}`, despues: { plan: datos.data.plan, alumno: r.datos.id } });
    aprobadas++;
  }
  revalidatePath("/admin/solicitudes");
  return { ok: true, datos: { aprobadas, errores } };
}

export async function rechazarSolicitud(id: string, motivo: string): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede rechazar solicitudes.");
  const datos = z.object({ id: z.uuid(), motivo: z.string().trim().max(300) }).safeParse({ id, motivo });
  if (!datos.success) return fallo("datos", "Solicitud no válida.");
  const admin = clienteAdmin();
  const { data: s } = await admin
    .from("solicitudes")
    .update({ estado: "rechazada", motivo_rechazo: datos.data.motivo || null, revisada_por: yo.id, revisada_en: new Date().toISOString() })
    .eq("id", datos.data.id)
    .eq("estado", "pendiente")
    .select("nombre, email")
    .maybeSingle();
  if (!s) return fallo("no_valida", "Esa solicitud ya no está pendiente.");
  await encolarEmail(20, s.email, `20:${datos.data.id}`, { nombre: s.nombre, motivo: datos.data.motivo || null }, true);
  await admin.from("auditoria").insert({ quien: yo.id, accion: "rechazar_solicitud", objeto: `solicitud:${datos.data.id}`, despues: { motivo: datos.data.motivo } });
  revalidatePath("/admin/solicitudes");
  return { ok: true, datos: undefined };
}

const esquemaAlta = z.object({
  nombre: v.nombre, email: v.email, whatsapp: v.whatsapp, plan,
  fecha_inicio: fechaOpcional, acceso_hasta: fechaOpcional, enviar_email: z.boolean(),
});

export async function altaManual(_: unknown, form: FormData): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede dar altas.");
  const datos = esquemaAlta.safeParse({
    nombre: form.get("nombre"), email: form.get("email"), whatsapp: form.get("whatsapp") ?? "", plan: form.get("plan"),
    fecha_inicio: form.get("fecha_inicio") ?? "", acceso_hasta: form.get("acceso_hasta") ?? "", enviar_email: form.get("enviar_email") === "on",
  });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos del alta.");
  const d = datos.data;
  const fechaAlta = d.fecha_inicio ? inicioDelDiaNY(d.fecha_inicio) : new Date();
  const r = await crearAlumno({
    nombre: d.nombre, email: d.email, whatsapp: d.whatsapp, plan: d.plan, origen: "manual", fechaAlta,
    accesoHasta: await finDeAcceso(d.plan, d.acceso_hasta, fechaAlta), enviarEmail: d.enviar_email,
  });
  if (r.ok) {
    await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "alta_manual", objeto: `perfil:${r.datos.id}`, despues: { plan: d.plan } });   // sin el email: el id del perfil basta (§16)
    revalidatePath("/admin/solicitudes");
  }
  return r;
}

// Dar acceso gratis (como el club): hasta una fecha (hora de Nueva York) o para siempre. Si no tiene cuenta, se crea
// y le llega el email 1. Al llegar la fecha, el cron «accesos» lo pausa.
const esquemaGratis = z.object({ nombre: v.nombre, email: v.email, plan, hasta: fechaOpcional, para_siempre: z.boolean() });

export async function darAccesoGratis(_: unknown, form: FormData): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede dar acceso gratis.");
  const datos = esquemaGratis.safeParse({
    nombre: form.get("nombre"), email: form.get("email"), plan: form.get("plan"), hasta: form.get("hasta") ?? "", para_siempre: form.get("para_siempre") === "on",
  });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");
  const d = datos.data;
  if (!d.para_siempre && !d.hasta) return fallo("datos", "Elige hasta qué día o marca «Para siempre».");
  const hasta = d.para_siempre ? null : finDelDiaNY(d.hasta!).toISOString();
  const admin = clienteAdmin();
  const { data: existe, error: e1 } = await admin.from("perfiles").select("id, rol").eq("email", d.email).maybeSingle();
  if (e1) return fallo("error", "No se ha podido comprobar el email. Inténtalo de nuevo.");
  // Al equipo no se le da acceso gratis: le quitaría el rol de su lado (plan) y no lo necesita (L3.8)
  if (existe && existe.rol !== "alumno") return fallo("equipo", "Ese email es de alguien del equipo: ya tiene acceso.");
  let id = existe?.id as string | undefined;
  if (id) {
    const { error: e2 } = await admin.from("perfiles").update({ acceso_gratis: true, acceso_hasta: hasta, estado: "activo", plan: d.plan }).eq("id", id).eq("rol", "alumno");
    if (e2) return fallo("error", "No se ha podido dar el acceso. Inténtalo de nuevo.");
  } else {
    const r = await crearAlumno({
      nombre: d.nombre, email: d.email, whatsapp: null, plan: d.plan, origen: "gratis", fechaAlta: new Date(),
      accesoHasta: hasta, enviarEmail: true, extra: { acceso_gratis: true },
    });
    if (!r.ok) return r;
    id = r.datos.id;
  }
  await admin.from("auditoria").insert({ quien: yo.id, accion: "acceso_gratis", objeto: `perfil:${id}`, despues: { plan: d.plan, hasta } });
  revalidatePath("/admin/solicitudes");
  return { ok: true, datos: { id } };
}

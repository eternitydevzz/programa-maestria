"use server";
// Oleada 4 (2 dic): acciones de la Bolsa (10), Canjes (16), Buzón (13) y Mentores (14). Con la sesión: RLS y las
// funciones de la base deciden; aquí solo se valida la entrada y se traducen los errores a mensajes claros.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const MENSAJES: Record<string, string> = {
  fases_no_suman_800: "Las fases tienen que sumar 800 puntos.",
  fases_con_postulaciones: "Ya hay alumnos postulados: las fases no se pueden cambiar (sí el título y los textos).",
  saldo_insuficiente: "No tienes saldo suficiente para este premio.",
  premio_ya_canjeado: "Este premio ya lo tienes canjeado.",
  opcion_no_valida: "Elige Claude Pro o Club Maestria.",
  no_pendiente: "Este canje ya está revisado.",
  no_marcada: "El alumno todavía no ha marcado esta fase.",
  sin_permiso: "No tienes permiso para esto.",
};
const traducir = (e: { message: string }, otro: string) => MENSAJES[Object.keys(MENSAJES).find((k) => e.message.includes(k)) ?? ""] ?? otro;
const id = z.uuid();

async function alumno() {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");
  return yo;
}

// ---------- Bolsa ----------
const postular = z.object({
  oferta: id,
  mensaje: z.string().trim().min(10, "Cuéntanos por qué quieres hacerlo (10 letras como mínimo).").max(2000, "Máximo 2.000 caracteres."),
  portafolio: z.string().trim().max(500).regex(/^https:\/\/\S+$/, "Pon el enlace a tu portafolio (empieza por https://)."),
});

export async function postularme(_: unknown, form: FormData): Promise<Resultado<null> | null> {
  const d = postular.safeParse({ oferta: form.get("oferta"), mensaje: form.get("mensaje") ?? "", portafolio: form.get("portafolio") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Datos no válidos.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const { error } = await (await clienteServidor()).from("bolsa_postulaciones").insert({ oferta_id: d.data.oferta, alumno_id: yo.id, mensaje: d.data.mensaje, portafolio: d.data.portafolio });
  if (error) return fallo("error", error.code === "23505" ? "Ya estás postulado a esta oferta." : "No hemos podido enviar tu postulación.");
  revalidatePath("/bolsa");
  return { ok: true, datos: null };
}

export async function marcarFase(postulacion: string, fase: string): Promise<Resultado<null>> {
  if (!id.safeParse(postulacion).success || !id.safeParse(fase).success) return fallo("datos", "Fase no válida.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const { error } = await (await clienteServidor()).from("bolsa_fases_alumno").upsert({ postulacion_id: postulacion, fase_id: fase, estado: "hecha", revisado_por: null, fecha: new Date().toISOString() });
  if (error) return fallo("error", "No hemos podido marcar la fase.");
  revalidatePath("/bolsa");
  return { ok: true, datos: null };
}

const oferta = z.object({
  id: z.union([z.literal(""), id]),
  titulo: z.string().trim().min(2, "Pon un título.").max(120),
  subtitulo: z.string().trim().max(200),
  info: z.string().trim().max(4000),
  activa: z.boolean(),
  proximamente: z.boolean().default(false),
  fases: z.array(z.object({ nombre: z.string().trim().min(2, "Cada fase necesita un nombre.").max(80), puntos: z.number().int().positive("Cada fase suma puntos.") })).min(1).max(20),
});

export async function guardarOferta(entrada: z.input<typeof oferta>): Promise<Resultado<{ id: string }>> {
  const d = oferta.safeParse(entrada);
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Datos no válidos.");
  const yo = await perfilParaAccion("admin", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo.");
  const { data, error } = await (await clienteServidor()).rpc("guardar_oferta", { p: d.data });
  if (error) return fallo("error", traducir(error, "No se ha podido guardar la oferta."));
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "bolsa_oferta", objeto: `oferta:${data}`, despues: d.data });
  revalidatePath("/admin/bolsa");
  revalidatePath("/bolsa");
  return { ok: true, datos: { id: data as string } };
}

export async function revisarFase(postulacion: string, fase: string, aprobar: boolean): Promise<Resultado<null>> {
  if (!id.safeParse(postulacion).success || !id.safeParse(fase).success) return fallo("datos", "Fase no válida.");
  const yo = await perfilParaAccion("admin", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo.");
  const { error } = await (await clienteServidor()).rpc("revisar_fase", { p_postulacion: postulacion, p_fase: fase, p_aprobar: aprobar === true });
  if (error) return fallo("error", traducir(error, "No se ha podido guardar."));
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: aprobar ? "bolsa_aprobar" : "bolsa_devolver", objeto: `fase:${fase}:${postulacion}` });
  revalidatePath("/admin/bolsa");
  return { ok: true, datos: null };
}

// ---------- Canjes ----------
const canje = z.object({ premio: z.enum(["vip_1500", "pro_club_2000", "max_3000", "max_presencial_5000"]), opcion: z.enum(["claude_pro", "club"]).nullable() });

export async function canjearPremio(premio: string, opcion: string | null): Promise<Resultado<null>> {
  const d = canje.safeParse({ premio, opcion });
  if (!d.success) return fallo("datos", "Premio no válido.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const { error } = await (await clienteServidor()).rpc("canjear", { p_premio: d.data.premio, p_opcion: d.data.opcion });
  if (error) return fallo("error", traducir(error, "No hemos podido hacer el canje."));
  revalidatePath("/canjear");
  return { ok: true, datos: null };
}

export async function revisarCanje(canjeId: string, aprobar: boolean): Promise<Resultado<null>> {
  if (!id.safeParse(canjeId).success) return fallo("datos", "Canje no válido.");
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin.");
  const { error } = await (await clienteServidor()).rpc("revisar_canje", { p_canje: canjeId, p_aprobar: aprobar === true });
  if (error) return fallo("error", traducir(error, "No se ha podido guardar."));
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: aprobar ? "canje_aprobar" : "canje_rechazar", objeto: `canje:${canjeId}` });
  revalidatePath("/admin/canjes");
  return { ok: true, datos: null };
}

// ---------- Buzón ----------
const propuesta = z.object({ titulo: z.string().trim().min(3, "Pon un título (3 letras como mínimo).").max(120), texto: z.string().trim().max(2000) });

export async function proponerMejora(_: unknown, form: FormData): Promise<Resultado<null> | null> {
  const d = propuesta.safeParse({ titulo: form.get("titulo") ?? "", texto: form.get("texto") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Datos no válidos.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const { error } = await (await clienteServidor()).from("buzon_propuestas").insert({ alumno_id: yo.id, ...d.data });
  if (error) return fallo("error", "No hemos podido enviar tu propuesta.");
  revalidatePath("/buzon");
  return { ok: true, datos: null };
}

export async function votar(propuestaId: string, si: boolean): Promise<Resultado<null>> {
  if (!id.safeParse(propuestaId).success) return fallo("datos", "Propuesta no válida.");
  const yo = await alumno();
  if ("ok" in yo) return yo;
  const supabase = await clienteServidor();
  const { error } = si
    ? await supabase.from("buzon_votos").upsert({ propuesta_id: propuestaId, alumno_id: yo.id }, { ignoreDuplicates: true })
    : await supabase.from("buzon_votos").delete().eq("propuesta_id", propuestaId).eq("alumno_id", yo.id);
  return error ? fallo("error", "No hemos podido guardar tu voto.") : { ok: true, datos: null };
}

export async function estadoPropuesta(propuestaId: string, estado: string): Promise<Resultado<null>> {
  const d = z.object({ id, estado: z.enum(["nueva", "en_marcha", "hecha"]) }).safeParse({ id: propuestaId, estado });
  if (!d.success) return fallo("datos", "Estado no válido.");
  const yo = await perfilParaAccion("admin", "editor", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo.");
  const { error } = await (await clienteServidor()).from("buzon_propuestas").update({ estado: d.data.estado }).eq("id", d.data.id);
  if (error) return fallo("error", "No se ha podido guardar.");
  revalidatePath("/buzon");
  return { ok: true, datos: null };
}

export async function borrarPropuesta(propuestaId: string): Promise<Resultado<null>> {
  if (!id.safeParse(propuestaId).success) return fallo("datos", "Propuesta no válida.");
  const yo = await perfilParaAccion("alumno", "admin", "editor", "revisor");
  if (!yo) return fallo("sin_sesion", "Inicia sesión.");
  const { error, count } = await (await clienteServidor()).from("buzon_propuestas").delete({ count: "exact" }).eq("id", propuestaId);
  if (error || !count) return fallo("error", "No se ha podido borrar.");
  revalidatePath("/buzon");
  return { ok: true, datos: null };
}

// ---------- Mentores ----------
const mensaje = z.object({ mentor: id, alumno: z.union([z.literal(""), id]), texto: z.string().trim().min(1, "Escribe un mensaje.").max(4000, "Máximo 4.000 caracteres.") });

export async function enviarMensaje(_: unknown, form: FormData): Promise<Resultado<null> | null> {
  const d = mensaje.safeParse({ mentor: form.get("mentor"), alumno: form.get("alumno") ?? "", texto: form.get("texto") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Mensaje no válido.");
  const yo = await perfilParaAccion("alumno", "admin", "editor", "revisor");
  if (!yo) return fallo("sin_sesion", "Inicia sesión.");
  const deAlumno = yo.rol === "alumno";
  if (deAlumno && !tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");
  if (!deAlumno && !d.data.alumno) return fallo("datos", "Falta el alumno.");
  const { error } = await (await clienteServidor()).from("mentor_mensajes")
    .insert({ alumno_id: deAlumno ? yo.id : d.data.alumno, mentor_id: d.data.mentor, de_alumno: deAlumno, texto: d.data.texto });
  if (error) return fallo("error", "No hemos podido enviar el mensaje.");
  revalidatePath(deAlumno ? "/mentor" : "/admin/mentor");
  return { ok: true, datos: null };
}

export async function marcarChatLeido(alumnoId: string, mentorId: string): Promise<void> {
  if (!id.safeParse(alumnoId).success || !id.safeParse(mentorId).success) return;
  await (await clienteServidor()).rpc("leer_chat", { p_alumno: alumnoId, p_mentor: mentorId });
}

"use server";
// Acciones públicas de acceso (plan técnico §7 y §8.5): entrar, solicitar acceso con código, reenviar el código,
// crear contraseña y recuperarla. Todas validan con Zod y devuelven { ok, datos } | { ok: false, error }.
import { createHash, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CADUCA_MIN, MAX_INTENTOS, codigoCorrecto, generarCodigo, hashCodigo } from "@/lib/codigos";
import { encolarEmail } from "@/lib/correo/enviar";
import { entorno } from "@/lib/entorno";
import { destinoSeguro } from "@/lib/rutas";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import * as v from "@/lib/validacion";
import { fallo, type Resultado } from "@/lib/validacion";

const ESPERA_FALLO_MS = 700; // frena los intentos de adivinar contraseñas
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ipCliente(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconocida";
}

// Entrar -------------------------------------------------------------------------------
export async function entrar(_: unknown, form: FormData): Promise<Resultado> {
  const datos = z.object({ email: v.email, clave: z.string().min(1).max(200) }).safeParse({ email: form.get("email"), clave: form.get("clave") });
  if (!datos.success) return fallo("datos", "Escribe tu email y tu contraseña.");
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: datos.data.email, password: datos.data.clave });
  if (error) {
    // Registro de seguridad (§16, Panel → Equipo): sin email en claro ni contraseña; solo un resumen del email.
    // Como mucho 30 por hora y por IP (L3.4): un ataque de contraseñas no llena la auditoría
    const huella = createHash("sha256").update(datos.data.email).digest("hex").slice(0, 12);
    const admin = clienteAdmin();
    const { data: apuntar } = await admin.rpc("contar_intento", { p_clave: `aud_entrada:${await ipCliente()}`, p_ventana_seg: 3600, p_maximo: 30 });
    if (apuntar !== false) await admin.from("auditoria").insert({ accion: "entrada_fallida", objeto: `email:${huella}` });
    await esperar(ESPERA_FALLO_MS);
    return fallo("credenciales", "Email o contraseña incorrectos.");
  }
  redirect(destinoSeguro(form.get("desde")));
}

export async function salir(): Promise<void> {
  const supabase = await clienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}

// Solicitar acceso: crea la solicitud sin verificar y manda el código (email 19) al momento --------
const esquemaSolicitud = z.object({ nombre: v.nombre, email: v.email, whatsapp: v.whatsapp });

// Si el email ya tiene cuenta no se dice (L4) y la pantalla es la misma que para los demás, la del código (Cristian,
// 1 nov): le llega el email 24 «Ya tienes cuenta, entra aquí». El id de solicitud es inventado y no existe, así que
// ningún código lo valida.
export type RespuestaSolicitud = { solicitudId: string; email: string };

export async function solicitarAcceso(_: unknown, form: FormData): Promise<Resultado<RespuestaSolicitud>> {
  if (v.pareceBot(form.get("web"), form.get("t"))) return fallo("bot", "No hemos podido enviar tu solicitud. Espera unos segundos y vuelve a intentarlo.");
  const datos = esquemaSolicitud.safeParse({ nombre: form.get("nombre"), email: form.get("email"), whatsapp: form.get("whatsapp") ?? "" });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");
  const admin = clienteAdmin();

  const { data: permitido } = await admin.rpc("contar_intento", { p_clave: `solicitar:${await ipCliente()}`, p_ventana_seg: 60, p_maximo: 5 });
  if (permitido === false) return fallo("demasiados_intentos", "Demasiados intentos. Espera un minuto y vuelve a probar.");

  const { nombre, email, whatsapp } = datos.data;
  const { data: cuenta } = await admin.from("perfiles").select("id, nombre").eq("email", email).maybeSingle();
  if (cuenta) {
    await encolarEmail(24, email, `24:${cuenta.id}:${Date.now()}`, { nombre: (cuenta.nombre as string).split(" ")[0] }, true).catch((e: Error) => {
      console.error(JSON.stringify({ accion: "solicitarAcceso", paso: "email_24", error: e.message }));
    });
    return { ok: true, datos: { solicitudId: randomUUID(), email } };
  }

  const { data: abierta } = await admin.from("solicitudes").select("id, estado").eq("email", email).in("estado", ["sin_verificar", "pendiente"]).maybeSingle();
  if (abierta?.estado === "pendiente") return fallo("ya_pedida", "Tu solicitud ya está en revisión. Te escribimos al email cuando esté aprobada.");

  let solicitudId = abierta?.id as string | undefined;
  if (!solicitudId) {
    const { data: nueva, error } = await admin
      .from("solicitudes")
      .insert({ nombre, email, whatsapp, es_prueba: v.esCorreoDePrueba(email) })
      .select("id")
      .single();
    if (error || !nueva) return fallo("error", "No hemos podido guardar tu solicitud. Inténtalo de nuevo.");
    solicitudId = nueva.id as string;
  }
  await enviarCodigo(solicitudId, nombre, email);
  return { ok: true, datos: { solicitudId, email } };
}

async function enviarCodigo(solicitudId: string, nombre: string, email: string) {
  const codigo = generarCodigo();
  const admin = clienteAdmin();
  await admin
    .from("solicitudes")
    .update({ codigo_hash: hashCodigo(solicitudId, codigo), codigo_caduca: new Date(Date.now() + CADUCA_MIN * 60_000).toISOString(), intentos_codigo: 0 })
    .eq("id", solicitudId);
  // La clave única lleva la hora: cada código es un email distinto (el código no se guarda en la cola)
  await encolarEmail(19, email, `19:${solicitudId}:${Date.now()}`, { nombre }, true, { codigo });
}

// Verificar el código: 6 cifras, 15 minutos, 5 intentos → la solicitud pasa a pendiente y avisa al admin -----
export async function verificarCodigo(_: unknown, form: FormData): Promise<Resultado> {
  const datos = z.object({ solicitudId: z.uuid(), codigo: v.codigo6 }).safeParse({ solicitudId: form.get("solicitudId"), codigo: form.get("codigo") });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Escribe el código de 6 cifras.");
  const { solicitudId, codigo } = datos.data;
  const admin = clienteAdmin();
  const { data: s } = await admin
    .from("solicitudes")
    .select("id, nombre, email, estado, codigo_hash, codigo_caduca, intentos_codigo")
    .eq("id", solicitudId)
    .maybeSingle();
  // Sin solicitud (el id inventado de un email que ya tiene cuenta): un código incorrecto más, sin decir por qué
  if (!s) {
    await esperar(ESPERA_FALLO_MS);
    return fallo("codigo_incorrecto", "Código incorrecto. Revisa el último email que te enviamos.");
  }
  if (s.estado !== "sin_verificar") return fallo("no_valida", "Esta solicitud ya no admite códigos. Vuelve a solicitar acceso.");
  if (s.intentos_codigo >= MAX_INTENTOS) return fallo("sin_intentos", "Has agotado los 5 intentos. Pide un código nuevo.");
  if (!s.codigo_caduca || new Date(s.codigo_caduca) < new Date()) return fallo("codigo_caducado", "El código ha caducado. Pide uno nuevo.");

  if (!codigoCorrecto(s.codigo_hash, solicitudId, codigo)) {
    const intentos = s.intentos_codigo + 1;
    await admin.from("solicitudes").update({ intentos_codigo: intentos }).eq("id", solicitudId);
    await esperar(ESPERA_FALLO_MS);
    const quedan = MAX_INTENTOS - intentos;
    return fallo(quedan > 0 ? "codigo_incorrecto" : "sin_intentos", quedan > 0 ? `Código incorrecto. Te quedan ${quedan} intentos.` : "Has agotado los 5 intentos. Pide un código nuevo.");
  }

  await admin
    .from("solicitudes")
    .update({ estado: "pendiente", email_verificado_en: new Date().toISOString(), codigo_hash: null, codigo_caduca: null })
    .eq("id", solicitudId);
  await encolarEmail(21, entorno().ADMIN_EMAIL, `21:${solicitudId}`, { nombre: s.nombre, email: s.email }, true).catch(() => {
    // Si el aviso al admin falla, queda en la cola y el cron lo reintenta: la solicitud ya está guardada
  });
  return { ok: true, datos: undefined };
}

// Reenviar el código: máximo 3 por hora y solicitud -------------------------------------------
export async function reenviarCodigo(solicitudId: string): Promise<Resultado> {
  if (!z.uuid().safeParse(solicitudId).success) return fallo("datos", "Solicitud no válida.");
  const admin = clienteAdmin();
  const { data: permitido } = await admin.rpc("contar_intento", { p_clave: `reenviar:${solicitudId}`, p_ventana_seg: 3600, p_maximo: 3 });
  if (permitido === false) return fallo("demasiados_intentos", "Ya te enviamos 3 códigos en la última hora. Espera un poco.");
  const { data: s } = await admin.from("solicitudes").select("nombre, email, estado").eq("id", solicitudId).maybeSingle();
  if (!s) return { ok: true, datos: undefined }; // id inventado (ya tiene cuenta): se responde igual y no se envía nada
  if (s.estado !== "sin_verificar") return fallo("no_valida", "Esta solicitud ya no admite códigos.");
  await enviarCodigo(solicitudId, s.nombre, s.email);
  return { ok: true, datos: undefined };
}

// Crear contraseña (desde el email de acceso o de recuperar: ya hay sesión por /auth/confirmar) -----------
export async function crearClave(_: unknown, form: FormData): Promise<Resultado> {
  const datos = z
    .object({ clave: v.clave, repetir: z.string() })
    .refine((d) => d.clave === d.repetir, { message: "Las dos contraseñas no coinciden", path: ["repetir"] })
    .safeParse({ clave: form.get("clave"), repetir: form.get("repetir") });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa la contraseña.");
  const supabase = await clienteServidor();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fallo("sin_sesion", "El enlace ha caducado. Pide uno nuevo desde «Recuperar contraseña».");
  const { error } = await supabase.auth.updateUser({ password: datos.data.clave });
  if (error) return fallo("error", error.message.includes("different") ? "Usa una contraseña distinta de la anterior." : "No hemos podido guardar la contraseña. Inténtalo de nuevo.");
  // Email 7 (bienvenida): solo la primera vez; la clave única evita repetirlo si recupera la contraseña después
  const { data: p } = await supabase.from("perfiles").select("nombre, email, plan, rol").eq("id", auth.user.id).maybeSingle();
  if (p?.rol === "alumno" && p.plan) {
    await encolarEmail(7, p.email, `7:${auth.user.id}`, { nombre: p.nombre.split(" ")[0], plan: p.plan }).catch(() => {
      // La cola lo reintenta: no se frena la entrada del alumno por un email
    });
  }
  redirect("/inicio");
}

// Recuperar contraseña: siempre responde lo mismo (no revela si el email tiene cuenta) ---------------
export async function recuperarClave(_: unknown, form: FormData): Promise<Resultado> {
  const datos = v.email.safeParse(form.get("email"));
  if (!datos.success) return fallo("datos", "Escribe un email válido.");
  const admin = clienteAdmin();
  const { data: permitido } = await admin.rpc("contar_intento", { p_clave: `recuperar:${await ipCliente()}`, p_ventana_seg: 3600, p_maximo: 5 });
  if (permitido === false) return fallo("demasiados_intentos", "Demasiados intentos. Espera un poco y vuelve a probar.");
  const supabase = await clienteServidor();
  await supabase.auth.resetPasswordForEmail(datos.data, { redirectTo: `${entorno().SITE_URL}/crear-clave` });
  return { ok: true, datos: undefined };
}

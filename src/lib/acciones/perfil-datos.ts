"use server";
// Perfil (Fase 8): nombre y WhatsApp, cambiar la contraseña y el email (el email solo por Auth, con enlace al nuevo:
// proteger_perfil no deja tocar perfiles.email a mano).
// La foto sigue en acciones/perfil.ts (Fase 2). La zona horaria la manda el navegador al entrar (L3.2, FijarZona).
// Un alumno pausado no cambia nada (L3.9).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MENSAJE_PAUSADO, estaPausado, perfilParaAccion } from "@/lib/dal";
import { zonaDelNavegador } from "@/lib/directos/horario";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { entorno } from "@/lib/entorno";
import { clave, emailNuevo, fallo, nombre, whatsapp, type Resultado } from "@/lib/validacion";
import { mensajeErrorClave } from "@/lib/acceso/mensaje-clave";

const esquemaDatos = z.object({ nombre, whatsapp });

export async function guardarDatos(_previo: Resultado | null, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tus datos.");
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const d = esquemaDatos.safeParse({ nombre: form.get("nombre") ?? "", whatsapp: form.get("whatsapp") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Revisa los datos.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update(d.data).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido guardar tus datos. Inténtalo de nuevo.");
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

const esquemaClave = z.object({ clave, repetir: z.string() }).refine((v) => v.clave === v.repetir, { message: "Las dos contraseñas no coinciden", path: ["repetir"] });

export async function cambiarClave(_previo: Resultado | null, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para cambiar tu contraseña.");
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const d = esquemaClave.safeParse({ clave: form.get("clave") ?? "", repetir: form.get("repetir") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Revisa la contraseña.");
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.updateUser({ password: d.data.clave });
  if (error?.code === "weak_password") return fallo("debil", mensajeErrorClave(error)); // filtrada o demasiado fácil (HaveIBeenPwned)
  if (error) return fallo(error.code === "same_password" ? "misma" : "error", error.code === "same_password" ? "Esa ya es tu contraseña: elige otra." : "No hemos podido cambiar tu contraseña. Inténtalo de nuevo.");
  return { ok: true, datos: undefined };
}

// Cambiar el email (Cristian, 1 nov): Supabase manda un enlace al email nuevo y solo lo cambia cuando el alumno lo pulsa
// (/auth/confirmar, tipo email_change). Al cambiar, el trigger copiar_email_a_perfil lo copia a perfiles y quita email_rebota.
export async function cambiarEmail(_previo: Resultado<{ email: string }> | null, form: FormData): Promise<Resultado<{ email: string }>> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para cambiar tu email.");
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const supabase = await clienteServidor();
  const { data: p } = await supabase.from("perfiles").select("email").eq("id", yo.id).single();
  const d = emailNuevo(p?.email ?? "").safeParse(form.get("email") ?? "");
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Escribe un email válido");
  const { error } = await supabase.auth.updateUser({ email: d.data }, { emailRedirectTo: `${entorno().SITE_URL}/perfil` });
  if (error?.code === "email_exists") return fallo("ya_existe", "Ese email ya tiene una cuenta. Usa otro.");
  if (error?.code === "over_email_send_rate_limit") return fallo("espera", "Acabamos de enviarte un enlace. Espera un minuto y vuelve a probar.");
  if (error) return fallo("error", "No hemos podido enviar el enlace. Inténtalo de nuevo.");
  return { ok: true, datos: { email: d.data } };
}

// «El día» del alumno (Maestro, Simulador, drip) va con la zona de su navegador. Solo si cambia y como mucho 3 veces al
// día (contar_intento), para que nadie juegue con los topes del día. La base solo acepta zonas de pg_timezone_names.
export async function guardarZona(zona: string): Promise<Resultado> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const z = zonaDelNavegador(zona);
  if (!z) return fallo("datos", "Zona horaria no válida.");
  if (z === yo.zona_horaria) return { ok: true, datos: undefined };
  const { data: permitido } = await clienteAdmin().rpc("contar_intento", { p_clave: `zona:${yo.id}`, p_ventana_seg: 86400, p_maximo: 3 });
  if (permitido === false) return fallo("demasiados_intentos", "Demasiados cambios de zona hoy.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update({ zona_horaria: z }).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido guardar tu zona horaria.");
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

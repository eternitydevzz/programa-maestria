"use server";
// Sistemas → «tu usuario de GitHub» (plan §7.7). En la Fase 7 solo se guarda y se enseña su estado; la invitación al equipo
// de la organización, el email 16 y sacarlo al pausar van en la Fase C (Cristian, 31 oct). Solo el programa completo.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esClub, perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

// Reglas de GitHub: 1 a 39 caracteres, letras, números y guiones, sin guion al principio ni al final ni dos seguidos
const usuarioGithub = z.string().trim().regex(/^(?!-)(?!.*--)[A-Za-z0-9-]{1,39}(?<!-)$/, "Escribe tu usuario de GitHub (letras, números y guiones), sin la @ ni la URL");

export async function guardarGithub(_: unknown, form: FormData): Promise<Resultado<{ usuario: string }>> {
  const yo = await perfilParaAccion("alumno");
  if (!yo || !tieneAcceso(yo)) return fallo("sin_sesion", "Inicia sesión para guardar tu usuario.");
  if (esClub(yo)) return fallo("no_permitido", "Los Sistemas están en el programa completo.");
  const datos = usuarioGithub.safeParse(String(form.get("usuario") ?? "").replace(/^@|^https?:\/\/github\.com\//i, "").replace(/\/$/, ""));
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Usuario no válido.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update({ github_usuario: datos.data }).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido guardar tu usuario.");
  revalidatePath("/sistemas");
  return { ok: true, datos: { usuario: datos.data } };
}

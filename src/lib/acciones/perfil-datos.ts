"use server";
// Perfil (Fase 8): nombre y WhatsApp, y cambiar la contraseña. El email no se cambia (lo protege proteger_perfil).
// La foto sigue en acciones/perfil.ts (Fase 2).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { clave, fallo, nombre, whatsapp, type Resultado } from "@/lib/validacion";

const esquemaDatos = z.object({ nombre, whatsapp });

export async function guardarDatos(_previo: Resultado | null, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tus datos.");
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
  const d = esquemaClave.safeParse({ clave: form.get("clave") ?? "", repetir: form.get("repetir") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Revisa la contraseña.");
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.updateUser({ password: d.data.clave });
  if (error) return fallo(error.code === "same_password" ? "misma" : "error", error.code === "same_password" ? "Esa ya es tu contraseña: elige otra." : "No hemos podido cambiar tu contraseña. Inténtalo de nuevo.");
  return { ok: true, datos: undefined };
}

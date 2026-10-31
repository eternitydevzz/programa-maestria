"use server";
// Datos del alumno (§16): pedir que se borren (la petición la aprueba el admin en la ficha; Cristian, 31 oct) y los avisos
// por email. La descarga de los datos es /api/mis-datos.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MENSAJE_PAUSADO, estaPausado, perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function pedirBorrado(_: unknown, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para pedir el borrado.");
  const datos = z.object({ motivo: z.string().trim().max(500, "Máximo 500 caracteres"), confirmo: z.literal("on", { message: "Marca la casilla para confirmar." }) })
    .safeParse({ motivo: form.get("motivo") ?? "", confirmo: form.get("confirmo") });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("borrados_pedidos").insert({ alumno_id: yo.id, motivo: datos.data.motivo || null });
  if (error) return error.code === "23505" ? fallo("ya_pedido", "Ya pediste el borrado: el equipo lo está revisando.") : fallo("error", "No hemos podido guardar tu petición.");
  revalidatePath("/perfil");
  return { ok: true, datos: undefined };
}

export async function guardarAvisosEmail(activo: boolean): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para cambiar tus avisos.");  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  if (typeof activo !== "boolean") return fallo("datos", "Valor no válido.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update({ avisos_email: activo }).eq("id", yo.id);
  return error ? fallo("error", "No hemos podido guardar tus avisos.") : { ok: true, datos: undefined };
}

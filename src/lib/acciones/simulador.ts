"use server";
// Panel → Simulador (plan §8.6d): escenarios (nombre, negocio, dificultad y los textos que interpreta Claude), con su estado
// «pendiente de revisión / revisado» y encendido o apagado. Solo el admin (RLS «admin escribe escenarios»).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { esquemaEscenario } from "@/lib/simulador/reglas";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function guardarEscenario(e: z.input<typeof esquemaEscenario>): Promise<Resultado<{ id: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede editar los escenarios.");
  const datos = esquemaEscenario.safeParse(e);
  if (!datos.success) {
    const x = datos.error.issues[0];
    return fallo("datos", `${x?.path.join(" › ") ?? ""}: ${x?.message ?? "Revisa los datos."}`);
  }
  const { id, ...campos } = datos.data;
  const supabase = await clienteServidor();
  // Cambiar los textos lo vuelve a dejar pendiente de revisión
  const { data, error } = id
    ? await supabase.from("simulador_escenarios").update({ ...campos, revisado: false }).eq("id", id).select("id").single()
    : await supabase.from("simulador_escenarios").insert({ ...campos, orden: 99 }).select("id").single();
  if (error || !data) return fallo("error", "No se ha podido guardar el escenario.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: id ? "escenario_editado" : "escenario_nuevo", objeto: `escenario:${data.id}`, despues: { nombre: campos.nombre } });
  revalidatePath("/admin/simulador");
  return { ok: true, datos: { id: data.id } };
}

export async function cambiarEscenario(id: string, cambio: { activo?: boolean; revisado?: boolean }): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar los escenarios.");
  const datos = z.object({ id: z.uuid(), activo: z.boolean().optional(), revisado: z.boolean().optional() }).safeParse({ id, ...cambio });
  if (!datos.success) return fallo("datos", "Cambio no válido.");
  const c = { activo: datos.data.activo, revisado: datos.data.revisado };
  const supabase = await clienteServidor();
  const { error } = await supabase.from("simulador_escenarios").update(c).eq("id", id);
  if (error) return fallo("error", "No se ha podido guardar.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "escenario_estado", objeto: `escenario:${id}`, despues: c });
  revalidatePath("/admin/simulador");
  return { ok: true, datos: undefined };
}

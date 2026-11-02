"use server";
// Campanita (Fase 4): marcar como leídas (la lista la lee /api/notificaciones). RLS: cada uno solo las suyas y solo puede cambiar «leída».
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

// ids vacío = todas
export async function marcarNotificaciones(ids: string[]): Promise<Resultado> {
  const datos = z.array(z.uuid()).max(100).safeParse(ids);
  if (!datos.success) return fallo("datos", "Avisos no válidos.");
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para ver tus avisos.");
  const supabase = await clienteServidor();
  let consulta = supabase.from("notificaciones").update({ leida: true }).eq("alumno_id", yo.id).eq("leida", false);
  if (datos.data.length) consulta = consulta.in("id", datos.data);
  const { error } = await consulta;
  return error ? fallo("error", "No hemos podido marcar tus avisos.") : { ok: true, datos: undefined };
}

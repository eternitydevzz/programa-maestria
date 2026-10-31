"use server";
// Campanita (Fase 4): las últimas 10 y marcar como leídas. RLS: cada uno solo las suyas y solo puede cambiar «leída».
import { z } from "zod";
import { estaPausado, perfilParaAccion } from "@/lib/dal";
import { leerNotificaciones, type Notificacion } from "@/lib/datos/notificaciones";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function misNotificaciones(): Promise<Resultado<{ lista: Notificacion[]; sinLeer: number }>> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para ver tus avisos.");
  if (estaPausado(yo)) return { ok: true, datos: { lista: [], sinLeer: 0 } };   // pausado: la campanita, vacía (L3.9)
  try {
    return { ok: true, datos: await leerNotificaciones(10) };
  } catch (e) {
    console.error(JSON.stringify({ accion: "misNotificaciones", error: (e as Error).message }));
    return fallo("error", "No hemos podido cargar tus avisos.");
  }
}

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

// Datos de los popups del alumno (mejora 8). Con la sesión, salvo el interruptor del directo (ajustes: solo lo lee el
// equipo por RLS; aquí lo lee el servidor con la clave de servicio, solo ese valor).
import "server-only";
import { cache } from "react";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import type { TipoAviso } from "@/lib/avisos/elegir";

// Una vez por petición: lo leen el popup de módulo nuevo y los avisos (que no salen si hay módulo nuevo)
export const leerModulosNuevos = cache(async () => (await clienteServidor()).rpc("mis_modulos_nuevos"));

export async function avisoDirectoEncendido(): Promise<boolean> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "avisos").maybeSingle();
  return (data?.valor as { directo?: boolean } | null)?.directo === true;
}

export async function leerAvisosVistos(alumnoId: string): Promise<{ tipo: TipoAviso; clave: string; visto_en: string }[]> {
  const { data } = await (await clienteServidor()).from("avisos_vistos").select("tipo, clave, visto_en").eq("alumno_id", alumnoId)
    .gt("visto_en", new Date(Date.now() - 8 * 86_400_000).toISOString());
  return (data ?? []) as { tipo: TipoAviso; clave: string; visto_en: string }[];
}

export async function clasesHechasDesde(alumnoId: string, desde: string): Promise<number> {
  const { count } = await (await clienteServidor()).from("progreso").select("clase_id", { count: "exact", head: true }).eq("alumno_id", alumnoId).gte("completada_en", desde);
  return count ?? 0;
}

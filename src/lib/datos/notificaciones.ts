// Notificaciones (Fase 4): las crean los triggers y el cron del drip; aquí solo se leen, con la sesión (cada uno las suyas).
import "server-only";
import { clienteServidor } from "@/lib/supabase/servidor";

export type Notificacion = { id: string; tipo: string; texto: string; enlace: string | null; leida: boolean; fecha: string };

export async function leerNotificaciones(limite: number): Promise<{ lista: Notificacion[]; sinLeer: number }> {
  const supabase = await clienteServidor();
  const [lista, sinLeer] = await Promise.all([
    supabase.from("notificaciones").select("id, tipo, texto, enlace, leida, fecha").order("fecha", { ascending: false }).limit(limite),
    supabase.from("notificaciones").select("id", { count: "exact", head: true }).eq("leida", false),
  ]);
  if (lista.error) throw new Error(`No se pudieron leer las notificaciones: ${lista.error.message}`);
  return { lista: (lista.data ?? []) as Notificacion[], sinLeer: sinLeer.count ?? 0 };
}

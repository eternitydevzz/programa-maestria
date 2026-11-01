// «Mundo» de quien mira el panel (como panel_mundo(), migración 0602): el equipo real no ve las cuentas de prueba y el
// de prueba solo ve las suyas. Para las consultas que no pasan por las funciones del panel (Cristian, 1 nov).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function miMundo(supabase: SupabaseClient): Promise<boolean> {
  const { data: yo } = await supabase.auth.getClaims(); // JWT verificado (ver usuarioActual)
  const { data } = await supabase.from("perfiles").select("es_prueba").eq("id", yo?.claims?.sub ?? "").maybeSingle();
  return Boolean(data?.es_prueba);
}

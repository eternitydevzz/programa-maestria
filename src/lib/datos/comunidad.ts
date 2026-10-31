// Comunidad (cierre del alumno): el enlace a la comunidad de verdad sale de ajustes.comunidad_enlace por
// comunidad_enlace() (migración 1101; el alumno no lee ajustes). Con la sesión. null = «Muy pronto».
import "server-only";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function leerEnlaceComunidad(): Promise<string | null> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("comunidad_enlace");
  if (error) throw new Error(`No se pudo leer el enlace de la comunidad: ${error.message}`);
  const enlace = typeof data === "string" ? data.trim() : "";
  return /^https:\/\/\S+$/.test(enlace) ? enlace : null;
}

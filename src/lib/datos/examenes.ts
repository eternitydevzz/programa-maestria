// El examen de un módulo para quien lo pide (27 nov): solo si puede hacerlo (test_disponible: publicado y con el módulo
// abierto; el equipo, también en borrador), con si lo aprobó y su mejor nota. Lo decide la base (mi_examen_modulo).
import "server-only";
import type { ExamenInfo } from "@/components/clase/ExamenDelModulo";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function examenDelModulo(moduloId: string): Promise<ExamenInfo | null> {
  const { data, error } = await (await clienteServidor()).rpc("mi_examen_modulo", { p_modulo: moduloId });
  if (error || !data) return null;
  return data as ExamenInfo;
}

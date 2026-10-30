// Ranking y nivel (Fase 4): por funciones de la base de datos que nunca devuelven ids ni emails (0503). Con la sesión.
import "server-only";
import type { FilaRanking, MiNivel, NivelRanking, Periodo, ReglasPuntos } from "@/lib/ranking";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function leerRanking(periodo: Periodo): Promise<{ filas: FilaRanking[]; niveles: NivelRanking[]; yo: MiNivel | null; reglas: ReglasPuntos }> {
  const supabase = await clienteServidor();
  const [filas, niveles, yo, reglas] = await Promise.all([
    supabase.rpc("ranking", { p_periodo: periodo }),
    supabase.rpc("ranking_niveles"),
    supabase.rpc("mi_nivel"),
    supabase.rpc("reglas_puntos"),
  ]);
  if (filas.error) throw new Error(`No se pudo leer el ranking: ${filas.error.message}`);
  return {
    filas: (filas.data ?? []) as FilaRanking[],
    niveles: (niveles.data ?? []) as NivelRanking[],
    yo: (yo.data as MiNivel | null) ?? null,
    reglas: (reglas.data as ReglasPuntos | null) ?? {},
  };
}

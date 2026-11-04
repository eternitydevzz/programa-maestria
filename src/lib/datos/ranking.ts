// Ranking y nivel (Fase 4): por funciones de la base de datos que nunca devuelven ids ni emails (0503). Con la sesión.
import "server-only";
import { soloConPuntos, type FilaRanking, type MiNivel, type NivelRanking, type Periodo, type ReglasPuntos } from "@/lib/ranking";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

// foto_url es una ruta del bucket privado fotos-perfil (ranking() solo la da si es de la carpeta del propio alumno):
// se firma aquí, 1 hora, como src/lib/foto-perfil.ts. Sin firma, la fila enseña la inicial.
export async function firmarFotos(filas: FilaRanking[]): Promise<FilaRanking[]> {
  const rutas = [...new Set(filas.map((f) => f.foto_url).filter((r): r is string => Boolean(r)))];
  if (!rutas.length) return filas;
  const { data } = await clienteAdmin().storage.from("fotos-perfil").createSignedUrls(rutas, 3600);
  const firmada = new Map((data ?? []).filter((d) => d.signedUrl && !d.error).map((d) => [d.path, d.signedUrl]));
  return filas.map((f) => ({ ...f, foto_url: (f.foto_url && firmada.get(f.foto_url)) || null }));
}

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
    filas: await firmarFotos(soloConPuntos((filas.data ?? []) as FilaRanking[])),
    niveles: (niveles.data ?? []) as NivelRanking[],
    yo: (yo.data as MiNivel | null) ?? null,
    reglas: (reglas.data as ReglasPuntos | null) ?? {},
  };
}

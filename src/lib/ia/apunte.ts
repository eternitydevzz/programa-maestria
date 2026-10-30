// Apunta cada llamada a la IA en generaciones_ia (de ahí sale el gasto del panel). Con la clave secreta: el alumno no
// puede escribir en esa tabla (RLS). Quien lo llame ya comprobó la sesión y el rol.
import "server-only";
import { clienteAdmin } from "@/lib/supabase/admin";
import { calcularCoste, type Uso } from "./precios";

export type Herramienta = "generar" | "maestro" | "simulador_personaje" | "simulador_ayuda" | "simulador_evaluacion" | "prerevision";

export type Apunte = {
  herramienta: Herramienta;
  modelo: string;
  uso: Uso;
  claseId?: string | null;
  alumnoId?: string | null;
  por?: string | null;
};

// Devuelve el coste en dólares. Si no se puede apuntar, da error: un gasto sin apuntar no se ve en el panel
export async function apuntarGeneracion(a: Apunte): Promise<number> {
  const coste = calcularCoste(a.modelo, a.uso);
  const { error } = await clienteAdmin().from("generaciones_ia").insert({
    herramienta: a.herramienta,
    modelo: a.modelo,
    tokens_in: a.uso.tokensIn,
    tokens_out: a.uso.tokensOut,
    tokens_cache_lectura: a.uso.cacheLectura ?? 0,
    tokens_cache_escritura: a.uso.cacheEscritura ?? 0,
    coste,
    clase_id: a.claseId ?? null,
    alumno_id: a.alumnoId ?? null,
    por: a.por ?? null,
  });
  if (error) throw new Error(`No se pudo apuntar el gasto de IA: ${error.message}`);
  return coste;
}

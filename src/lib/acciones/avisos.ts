"use server";
// Popups del alumno (mejora 8): marca uno como visto para que no vuelva a salir. Con su sesión (RLS: solo los suyos).
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const esquema = z.object({ tipo: z.enum(["directo", "sigue", "test", "semanal"]), clave: z.string().min(1).max(60) });

export async function marcarAvisoVisto(tipo: string, clave: string): Promise<Resultado<null>> {
  const d = esquema.safeParse({ tipo, clave });
  if (!d.success) return fallo("datos", "Aviso no válido.");
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Sin sesión.");
  const { error } = await (await clienteServidor()).from("avisos_vistos").upsert({ alumno_id: yo.id, ...d.data }, { onConflict: "alumno_id,tipo,clave", ignoreDuplicates: true });
  return error ? fallo("error", "No se pudo guardar.") : { ok: true, datos: null };
}

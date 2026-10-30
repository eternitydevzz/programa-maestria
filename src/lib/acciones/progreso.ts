"use server";
// Marcar o desmarcar una clase como completada. RLS exige clase_visible(): no se puede marcar lo que no se ve.
// Los puntos los pondrá un trigger en la Fase 4 (desmarcar no resta ni deja volver a sumar).
import { z } from "zod";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const entrada = z.object({ claseId: z.uuid(), hecha: z.boolean() });

export async function marcarClase(claseId: string, hecha: boolean): Promise<Resultado<{ hecha: boolean }>> {
  const datos = entrada.safeParse({ claseId, hecha });
  if (!datos.success) return fallo("datos", "Clase no válida.");
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tu progreso.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");

  const supabase = await clienteServidor();
  const { error } = datos.data.hecha
    ? await supabase.from("progreso").upsert({ alumno_id: yo.id, clase_id: claseId }, { onConflict: "alumno_id,clase_id", ignoreDuplicates: true })
    : await supabase.from("progreso").delete().eq("alumno_id", yo.id).eq("clase_id", claseId);
  if (error) {
    return error.code === "42501" ? fallo("no_visible", "Esta clase todavía no está abierta para ti.") : fallo("error", "No hemos podido guardar tu progreso. Inténtalo de nuevo.");
  }
  return { ok: true, datos: { hecha: datos.data.hecha } };
}

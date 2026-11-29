"use server";
// Popup «¡Nuevo módulo desbloqueado!» (Fase 5): marca como celebrados los módulos que se enseñaron. La base solo marca
// para quien llama y solo los que tiene abiertos (marcar_modulos_celebrados, migración 202611271700). Sin revalidar:
// el popup sigue en pantalla hasta que lo cierre; la próxima página ya no lo trae.
import { z } from "zod";
import { MENSAJE_PAUSADO, estaPausado, perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const MAX_MODULOS = 30;   // hay 24 módulos publicados (27 nov); más es una petición rara
const esquemaIds = z.array(z.uuid()).min(1).max(MAX_MODULOS);

export async function celebrarModulos(ids: string[]): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");
  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const datos = esquemaIds.safeParse(ids);
  if (!datos.success) return fallo("datos", "Módulos no válidos.");
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("marcar_modulos_celebrados", { p_ids: datos.data });
  if (error) {
    console.error("No se pudieron marcar los módulos celebrados", error.message);
    return fallo("error", "No hemos podido guardar. Inténtalo de nuevo.");
  }
  return { ok: true, datos: undefined };
}

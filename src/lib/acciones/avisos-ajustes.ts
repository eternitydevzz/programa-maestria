"use server";
// Interruptor del popup del directo (mejora 8): ajustes.avisos.directo. Solo el admin (RLS «admin escribe ajustes»).
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { perfilParaAccion } from "@/lib/dal";
import { fallo, type Resultado } from "@/lib/validacion";

export async function leerAvisoDirecto(): Promise<Resultado<boolean>> {
  if (!(await perfilParaAccion("admin"))) return fallo("sin_permiso", "Solo el admin.");
  const { data, error } = await (await clienteServidor()).from("ajustes").select("valor").eq("clave", "avisos").maybeSingle();
  if (error) return fallo("error", "No se pudo leer el interruptor.");
  return { ok: true, datos: (data?.valor as { directo?: boolean } | null)?.directo === true };
}

export async function guardarAvisoDirecto(encendido: boolean): Promise<Resultado<null>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiarlo.");
  if (typeof encendido !== "boolean") return fallo("datos", "Valor no válido.");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", "avisos").maybeSingle();
  const antes = (data?.valor ?? {}) as Record<string, unknown>;
  const valor = { ...antes, directo: encendido };
  const { error } = await supabase.from("ajustes").upsert({ clave: "avisos", valor, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se ha podido guardar.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "aviso_directo", objeto: "ajustes:avisos", antes, despues: valor });
  return { ok: true, datos: null };
}

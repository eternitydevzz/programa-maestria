"use server";
// Panel → Ajustes (plan §8.8): duración del completo, puntos, directos y popup de subir de plan. Solo admin; valida con
// Zod, guarda solo si cambió y deja el cambio en auditoria con antes/después (como ajustes-ia.ts). Los objetos se
// mezclan con lo guardado: así no se pierden claves que el formulario no enseña (la zona de los directos).
import { revalidatePath } from "next/cache";
import { perfilParaAccion } from "@/lib/dal";
import { estable, SECCIONES, type Seccion } from "@/lib/panel/ajustes-panel";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function guardarAjustePanel(seccion: Seccion, valores: unknown): Promise<Resultado<{ cambiado: boolean }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar estos ajustes.");
  if (typeof seccion !== "string" || !Object.hasOwn(SECCIONES, seccion)) return fallo("datos", "Sección no válida.");
  const s = SECCIONES[seccion];
  const x = s.esquema.safeParse(valores);
  if (!x.success) return fallo("valor_no_valido", x.error.issues[0]?.message ?? "Revisa los valores.");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", s.clave).maybeSingle();
  const antes = (data?.valor ?? null) as unknown;
  const objeto = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const despues = objeto(antes) && objeto(x.data) ? { ...antes, ...x.data } : x.data;
  if (estable(antes) === estable(despues)) return { ok: true, datos: { cambiado: false } };
  const { error } = await supabase.from("ajustes").upsert({ clave: s.clave, valor: despues, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se han podido guardar los ajustes.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "ajustes_panel", objeto: `ajustes:${s.clave}`, antes, despues });
  revalidatePath("/admin/ajustes");
  if (seccion === "popup") revalidatePath("/", "layout");
  return { ok: true, datos: { cambiado: true } };
}

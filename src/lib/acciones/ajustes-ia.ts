"use server";
// Panel → Ajustes → Maestro, Simulador e IA (C3). Solo admin; valida con Zod, guarda solo lo que cambió y deja cada
// cambio en auditoria con antes/después. Se usa desde la siguiente llamada (las rutas leen ajustes en cada petición).
import { revalidatePath } from "next/cache";
import { perfilParaAccion } from "@/lib/dal";
import { CLAVES_IA, esquemaAjustesIA } from "@/lib/panel/ajustes-ia";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function guardarAjustesIA(valores: unknown): Promise<Resultado<{ cambiados: number }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar estos ajustes.");
  const x = esquemaAjustesIA.safeParse(valores);
  if (!x.success) return fallo("valor_no_valido", x.error.issues[0]?.message ?? "Revisa los valores.");
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("ajustes").select("clave, valor").in("clave", [...CLAVES_IA]);
  const previo = new Map((antes ?? []).map((a) => [a.clave as string, a.valor]));
  const ahora = new Date().toISOString();
  // Comparar con las claves ordenadas: jsonb devuelve los objetos con otro orden y saldría «cambiado» sin serlo
  const estable = (v: unknown): string => JSON.stringify(v, (_, val) => (val && typeof val === "object" && !Array.isArray(val) ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => a.localeCompare(b))) : val));
  const cambios = CLAVES_IA.filter((k) => estable(previo.get(k) ?? null) !== estable(x.data[k]));
  if (!cambios.length) return { ok: true, datos: { cambiados: 0 } };
  const { error } = await supabase.from("ajustes").upsert(cambios.map((k) => ({ clave: k, valor: x.data[k], actualizado_por: yo.id, actualizado_en: ahora })));
  if (error) return fallo("error", "No se han podido guardar los ajustes.");
  await clienteAdmin().from("auditoria").insert(cambios.map((k) => ({ quien: yo.id, accion: "ajustes_ia", objeto: `ajustes:${k}`, antes: previo.get(k) ?? null, despues: x.data[k] })));
  revalidatePath("/admin/ajustes");
  return { ok: true, datos: { cambiados: cambios.length } };
}

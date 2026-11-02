"use server";
// Engranaje de las secciones del menú: solo el admin (RLS «admin escribe ajustes»). Guarda una sección cada vez.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { SECCIONES, leerAjustes, type AjusteSeccion, type Seccion } from "@/lib/secciones/secciones";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const esquema = z.object({ seccion: z.enum(SECCIONES), cambios: z.object({ oculta: z.boolean(), club: z.boolean(), completo: z.boolean() }).partial().strict() });

export async function guardarSeccion(seccion: Seccion, cambios: Partial<AjusteSeccion>): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar las secciones.");
  const datos = esquema.safeParse({ seccion, cambios });
  if (!datos.success) return fallo("datos", "Cambio no válido.");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", "secciones").maybeSingle();
  const antes = leerAjustes(data?.valor);
  const valor = { ...antes, [datos.data.seccion]: { ...antes[datos.data.seccion], ...datos.data.cambios } };
  const { error } = await supabase.from("ajustes").upsert({ clave: "secciones", valor, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se ha podido guardar.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "seccion", objeto: `seccion:${datos.data.seccion}`, antes: antes[datos.data.seccion], despues: valor[datos.data.seccion] });
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

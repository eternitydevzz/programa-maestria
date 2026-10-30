"use server";
// Panel → Ajustes → Emails (plan §8.8; en B2 solo Emails, Cristian 31 oct): editar asunto, título, texto y botón de cada
// email y verlo antes con los datos de ejemplo. «Enviarme una prueba», en la Fase C. Solo admin.
import { revalidatePath } from "next/cache";
import { EMAILS, esquemaTextos, esquemaTipoEditable } from "@/lib/correo/catalogo";
import { componer, type Textos, type TipoEmail } from "@/lib/correo/plantillas";
import { perfilParaAccion } from "@/lib/dal";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export async function vistaPreviaEmail(tipo: number, textos: Textos): Promise<Resultado<{ asunto: string; html: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede ver los emails.");
  const t = esquemaTipoEditable.safeParse(tipo);
  const x = esquemaTextos.safeParse(textos);
  if (!t.success || !x.success) return fallo("datos", x.error?.issues[0]?.message ?? "Email no válido.");
  const ficha = EMAILS.find((e) => e.tipo === tipo)!;
  const e = componer(tipo as TipoEmail, entorno().SITE_URL, ficha.ejemplo, x.data);
  return { ok: true, datos: { asunto: e.asunto, html: e.html } };
}

// Guarda los textos de un email (vacío = el texto de siempre). Se usan desde el siguiente envío
export async function guardarTextosEmail(tipo: number, textos: Textos): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar los emails.");
  const t = esquemaTipoEditable.safeParse(tipo);
  const x = esquemaTextos.safeParse(textos);
  if (!t.success || !x.success) return fallo("datos", x.error?.issues[0]?.message ?? "Email no válido.");
  const supabase = await clienteServidor();
  const { data } = await supabase.from("ajustes").select("valor").eq("clave", "textos_emails").maybeSingle();
  const todos = { ...((data?.valor ?? {}) as Record<string, Textos>) };
  const antes = todos[String(tipo)] ?? null;
  const limpio = Object.fromEntries(Object.entries(x.data).filter(([, v]) => v));
  if (Object.keys(limpio).length) todos[String(tipo)] = limpio;
  else delete todos[String(tipo)];
  const { error } = await supabase.from("ajustes").upsert({ clave: "textos_emails", valor: todos, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se han podido guardar los textos.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "textos_email", objeto: `email:${tipo}`, antes, despues: limpio });
  revalidatePath("/admin/ajustes");
  return { ok: true, datos: undefined };
}

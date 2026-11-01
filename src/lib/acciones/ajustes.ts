"use server";
// Panel → Ajustes → Emails (plan §8.8; en B2 solo Emails, Cristian 31 oct): editar asunto, título, texto y botón de cada
// email, verlo antes con los datos de ejemplo y enviarse una prueba (Fase C). Solo admin.
import { revalidatePath } from "next/cache";
import { EMAILS, esquemaTextos, esquemaTipoEditable } from "@/lib/correo/catalogo";
import { encolarEmail } from "@/lib/correo/enviar";
import { CID_LOGO } from "@/lib/correo/logo";
import { componer, type Textos, type TipoEmail } from "@/lib/correo/plantillas";
import { MARCA_PRUEBA } from "@/lib/correo/prueba";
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
  // En el email el logo va incrustado (cid:). La vista previa es un iframe aislado, sin la sesión de Vercel: academy
  // le bloquea /marca/logo.png (1 nov), así que usa el del bucket público «marca» de Supabase
  const logo = `${entorno().SUPABASE_URL}/storage/v1/object/public/marca/logo.png`;
  return { ok: true, datos: { asunto: e.asunto, html: e.html.replaceAll(`cid:${CID_LOGO}`, logo) } };
}

// «Enviarme una prueba» (Fase C): el email con los textos GUARDADOS y los datos de ejemplo, al email del admin y con
// «[Prueba]» en el asunto. Pasa por la cola (queda en emails_salida con su resend_id) y se envía al momento
export async function enviarmePrueba(tipo: number): Promise<Resultado<{ para: string }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede enviar pruebas.");
  const t = esquemaTipoEditable.safeParse(tipo);
  if (!t.success) return fallo("datos", "Ese email no se puede probar aquí.");
  const ficha = EMAILS.find((e) => e.tipo === tipo)!;
  const clave = `prueba:${tipo}:${Date.now()}`;
  try {
    await encolarEmail(tipo as TipoEmail, yo.email, clave, { ...ficha.ejemplo, [MARCA_PRUEBA]: true }, true);
  } catch {
    return fallo("error", "No se ha podido preparar la prueba.");
  }
  const { data } = await clienteAdmin().from("emails_salida").select("estado, error").eq("clave_unica", clave).maybeSingle();
  if (data?.estado !== "enviado") return fallo("error", `No se ha enviado: ${data?.error ?? "error desconocido"}.`);
  return { ok: true, datos: { para: yo.email } };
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

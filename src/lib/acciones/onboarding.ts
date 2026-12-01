"use server";
// Acciones de «Antes de empezar» (pieza 2, 27 nov; mejoras 5 y 5b, 1 dic): guardar las 10 preguntas con los datos y el
// DNI, firmar el contrato (todos los alumnos), marcar el vídeo y el grupo vistos y pasar «Tu agencia». Validan en el
// servidor y escriben con la clave del servidor (RLS no deja escribir al alumno). Cada una solo actúa en su paso.
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { encolarEmail } from "@/lib/correo/enviar";
import { perfilParaAccion } from "@/lib/dal";
import { leerOnboarding } from "@/lib/datos/onboarding";
import { nombrePrograma } from "@/lib/contratos/textos";
import { esquemaDatosPara } from "@/lib/onboarding/esquema";
import { datosEditables, type Paso } from "@/lib/onboarding/estado";
import { esquemaRespuestas } from "@/lib/onboarding/preguntas";
import { prepararFirma } from "@/lib/onboarding/firma";
import { clienteAdmin } from "@/lib/supabase/admin";
import { fallo, type Resultado } from "@/lib/validacion";

const CAMPOS = ["nombre_completo", "whatsapp", "pais", "direccion", "ciudad", "region", "codigo_postal", "compra_como",
  "empresa_nombre", "empresa_cargo", "programa", "forma_pago", "dni"] as const;
const marcada = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const ERROR = "No hemos podido guardarlo. Inténtalo de nuevo.";

export async function guardarDatos(_: unknown, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");
  // Solo en el paso «datos»: después, el programa lo corrige el equipo (si no, quien ya firmó podía cambiarse de programa)
  if (!datosEditables((await leerOnboarding(yo)).paso)) return fallo("no_toca", "Tus datos ya están guardados. Si hay que cambiar algo, escríbenos.");
  const crudo = Object.fromEntries(CAMPOS.map((k) => [k, String(form.get(k) ?? "")]));
  const datos = esquemaDatosPara(yo.plan).safeParse({ ...crudo, mayor_edad: marcada(form, "mayor_edad"), forma_pago: crudo.forma_pago || null });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? "Revisa los datos.");
  let crudas: unknown = null;
  try { crudas = JSON.parse(String(form.get("respuestas") ?? "")); } catch { /* sin respuestas: lo dice el esquema */ }
  const respuestas = esquemaRespuestas.safeParse(crudas);
  if (!respuestas.success) return fallo("respuestas", "Te falta responder alguna de las 10 preguntas.");
  const ahora = new Date().toISOString();
  const { error } = await clienteAdmin().from("onboarding").upsert({
    alumno_id: yo.id, ...datos.data, datos_en: ahora, respuestas: respuestas.data, respuestas_en: ahora,
  });
  if (error) {
    console.error(JSON.stringify({ accion: "guardarDatos", alumno: yo.id, error: error.message }));
    return fallo("error", ERROR);
  }
  return { ok: true, datos: undefined };
}

export async function firmarContrato(_: unknown, form: FormData): Promise<Resultado> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");
  const estado = await leerOnboarding(yo);
  if (estado.paso !== "contrato" || !estado.anexo || !estado.datos) return fallo("no_toca", "Ahora no hay ningún contrato pendiente de firmar.");
  const h = await headers();
  const r = prepararFirma({
    casillas: { leido: marcada(form, "leido"), prueba: marcada(form, "prueba"), electronico: marcada(form, "electronico"),
      cargos: marcada(form, "cargos"), nombre_firma: String(form.get("nombre_firma") ?? "") },
    nombreCompleto: estado.datos.nombre_completo,
    anexo: estado.anexo,
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "desconocida",
    navegador: h.get("user-agent") ?? "desconocido",
  });
  if (!r.ok) return r;

  const admin = clienteAdmin();
  // El anterior (otro programa u otra versión) deja de ser el vigente; se conserva
  const viejo = await admin.from("contratos").update({ vigente: false }).eq("alumno_id", yo.id).eq("vigente", true);
  if (viejo.error) return fallo("error", ERROR);
  const { data, error } = await admin.from("contratos").insert({ alumno_id: yo.id, ...r.datos }).select("id").single();
  // 23505: ya hay uno vigente (doble clic o dos pestañas): la firma ya está hecha
  if (error?.code === "23505") return { ok: true, datos: undefined };
  if (error || !data) {
    console.error(JSON.stringify({ accion: "firmarContrato", alumno: yo.id, error: error?.message }));
    return fallo("error", "No hemos podido guardar tu firma. Inténtalo de nuevo.");
  }
  await encolarEmail(25, yo.email, `25:${data.id}`, { nombre: yo.nombre.split(" ")[0], programa: nombrePrograma(r.datos.programa) })
    .catch((e: Error) => console.error(JSON.stringify({ accion: "firmarContrato", paso: "email_25", error: e.message })));
  return { ok: true, datos: undefined };
}

// Vídeo de bienvenida visto y grupo de WhatsApp visto (mejora 5): cada uno solo en su paso
async function marcar(paso: Paso, columna: "video_visto_en" | "grupo_visto_en"): Promise<void> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) redirect("/login");
  if ((await leerOnboarding(yo)).paso === paso) {
    const { error } = await clienteAdmin().from("onboarding").update({ [columna]: new Date().toISOString() }).eq("alumno_id", yo.id);
    if (error) console.error(JSON.stringify({ accion: `marcar_${paso}`, alumno: yo.id, error: error.message }));
  }
  revalidatePath("/", "layout");
  redirect("/inicio");
}
export async function marcarVideoVisto(): Promise<void> { await marcar("video", "video_visto_en"); }
export async function marcarGrupoVisto(): Promise<void> { await marcar("grupo", "grupo_visto_en"); }

export async function terminarOnboarding(): Promise<void> {
  const yo = await perfilParaAccion("alumno");
  if (!yo) redirect("/login");
  const estado = await leerOnboarding(yo);
  if (estado.paso === "agencia") {
    const { error } = await clienteAdmin().from("onboarding").update({ agencia_vista_en: new Date().toISOString() }).eq("alumno_id", yo.id);
    if (error) console.error(JSON.stringify({ accion: "terminarOnboarding", alumno: yo.id, error: error.message }));
  }
  // El layout de la plataforma (la Puerta) no se vuelve a pedir al navegar: sin esto seguiría enseñando la pantalla
  revalidatePath("/", "layout");
  redirect("/inicio");
}

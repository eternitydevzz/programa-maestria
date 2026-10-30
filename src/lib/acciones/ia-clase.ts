"use server";
// «Generar con IA» en el editor de clase (Fase 3 · entrega 3, plan técnico §7 y §8.3): solo editor y admin.
// Genera con la transcripción GUARDADA (Cristian, 30 oct) los bloques elegidos y devuelve la propuesta: no guarda nada
// en la clase (al aceptar, el bloque va al formulario y se guarda con «Guardar cambios», que ya invalida la caché).
// Las faq[] se guardan aparte, en respuestas_guardadas en borrador (reemplazar_faq_ia). El gasto lo apunta lib/ia.
import { z } from "zod";
import { perfilParaAccion, type Perfil } from "@/lib/dal";
import { AvisoIA, generarContenidoClase, modeloGenerar } from "@/lib/ia/cliente";
import { esquemaBloques, esquemaGeneracion, type Propuesta } from "@/lib/ia/esquemas";
import type { Modelo } from "@/lib/ia/precios";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const SIN_PERMISO = "Solo el equipo de contenido puede usar Generar con IA.";
const NO_GENERADO = "No hemos podido generar el contenido. Inténtalo de nuevo.";
const uuid = z.uuid();

// Gasto de IA de la clase: solo el admin (RLS «admin lee» de generaciones_ia; Cristian, 30 oct). Para el editor, null.
async function gastoClase(yo: Perfil, claseId: string): Promise<number | null> {
  if (yo.rol !== "admin") return null;
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("generaciones_ia").select("coste").eq("clase_id", claseId);
  if (error) return null;
  return Math.round((data ?? []).reduce((s, f) => s + Number(f.coste), 0) * 100_000) / 100_000;
}

export type InfoIA = { modelo: Modelo; caracteres: number; gastoClase: number | null };

// Lo que necesita la pestaña antes de generar: con qué modelo (o el simulador), cuánto mide la transcripción guardada
// (para el coste estimado) y, solo para el admin, lo gastado en la clase
export async function leerInfoIA(claseId: string): Promise<Resultado<InfoIA>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  if (!uuid.safeParse(claseId).success) return fallo("datos", "Esa clase no existe.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("clases_contenido").select("transcripcion").eq("clase_id", claseId).maybeSingle();
  if (error) return fallo("error", "No hemos podido leer la transcripción. Recarga la página.");
  try {
    const modelo: Modelo = process.env.ANTHROPIC_API_KEY ? await modeloGenerar() : "simulador";
    return { ok: true, datos: { modelo, caracteres: (data?.transcripcion as string | null)?.trim().length ?? 0, gastoClase: await gastoClase(yo, claseId) } };
  } catch (e) {
    console.error("leerInfoIA", e);
    return fallo("error", "El modelo de Generar con IA no está bien configurado en Ajustes.");
  }
}

export type GeneradoIA = { propuesta: Propuesta; modelo: string; coste: number; gastoClase: number | null };

export async function generarConIA(claseId: string, bloques: string[]): Promise<Resultado<GeneradoIA>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, bloques: esquemaBloques }).safeParse({ claseId, bloques });
  if (!datos.success) return fallo("datos", datos.error.issues[0]?.message ?? NO_GENERADO);
  const supabase = await clienteServidor();
  const [clase, contenido] = await Promise.all([
    supabase.from("clases").select("titulo").eq("id", claseId).maybeSingle(),
    supabase.from("clases_contenido").select("transcripcion").eq("clase_id", claseId).maybeSingle(),
  ]);
  if (clase.error || contenido.error) return fallo("error", NO_GENERADO);
  if (!clase.data) return fallo("no_existe", "Esa clase ya no existe.");
  try {
    const r = await generarContenidoClase({
      claseId, titulo: clase.data.titulo as string, transcripcion: (contenido.data?.transcripcion as string | null) ?? "", por: yo.id, bloques: datos.data.bloques,
    });
    return { ok: true, datos: { propuesta: r.contenido, modelo: r.modelo, coste: r.coste, gastoClase: await gastoClase(yo, claseId) } };
  } catch (e) {
    if (e instanceof AvisoIA) return fallo("ia", e.message);
    console.error("generarConIA", e);
    return fallo("error", NO_GENERADO);
  }
}

// Al aceptar «Preguntas para Maestro»: sustituye los borradores ia_clase de la clase (nunca publicadas ni del equipo)
export async function guardarFaqIA(claseId: string, faq: Propuesta["faq"]): Promise<Resultado<{ n: number }>> {
  const yo = await perfilParaAccion("editor", "admin");
  if (!yo) return fallo("sin_permiso", SIN_PERMISO);
  const datos = z.object({ claseId: uuid, faq: esquemaGeneracion.shape.faq }).safeParse({ claseId, faq });
  if (!datos.success) return fallo("datos", "Hay una pregunta vacía o demasiado larga.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("reemplazar_faq_ia", { p_clase: claseId, p_faq: datos.data.faq });
  if (error) {
    console.error("guardarFaqIA", error);
    return fallo("error", "No hemos podido guardar las preguntas. Inténtalo de nuevo.");
  }
  // respuestas_guardadas no está en la caché de contenido: no hace falta updateTag
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "guardar_faq_ia", objeto: `clase:${claseId}`, antes: null, despues: { preguntas: datos.data.faq.length } });
  return { ok: true, datos: { n: Number(data ?? 0) } };
}

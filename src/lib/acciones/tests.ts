"use server";
// Tests para subir de nivel (Cristian, 2 nov; migración 202611020002): la lista, las preguntas (sin la correcta) y la
// corrección. Todo lo decide la base de datos (test_disponible, corregir_test); aquí solo se valida y se traduce.
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export type TestLista = { id: string; titulo: string; tipo: "modulo" | "nivel"; modulo: string | null; nivel: string | null; preguntas: number; borrador: boolean; aprobado: boolean; puntos: number };
export type TestParaHacer = { id: string; titulo: string; preguntas: { p: string; o: string[] }[] };
// revision: solo de las falladas, la correcta (0-3) y por qué (27 nov)
export type Correccion = { aciertos: number; total: number; aprobado: boolean; puntos: number; ya_aprobado: boolean; falladas: number[];
  revision: { i: number; correcta: number; explicacion: string | null }[] };

const NO = "No hemos podido cargar el test. Inténtalo de nuevo.";

export async function misTests(): Promise<Resultado<TestLista[]>> {
  if (!(await perfilParaAccion())) return fallo("sin_sesion", "Inicia sesión para hacer tests.");
  const { data, error } = await (await clienteServidor()).rpc("mis_tests");
  return error ? fallo("error", NO) : { ok: true, datos: (data ?? []) as TestLista[] };
}

export async function empezarTest(id: string): Promise<Resultado<TestParaHacer>> {
  if (!z.uuid().safeParse(id).success) return fallo("datos", NO);
  if (!(await perfilParaAccion())) return fallo("sin_sesion", "Inicia sesión para hacer tests.");
  const { data, error } = await (await clienteServidor()).rpc("test_para_hacer", { p_test: id });
  if (error) return fallo("error", NO);
  return data ? { ok: true, datos: data as TestParaHacer } : fallo("no_disponible", "Este test no está disponible para ti ahora.");
}

export async function enviarTest(id: string, respuestas: number[]): Promise<Resultado<Correccion>> {
  const datos = z.object({ id: z.uuid(), respuestas: z.array(z.number().int().min(0).max(3)).min(1).max(50) }).safeParse({ id, respuestas });
  if (!datos.success) return fallo("datos", "Responde todas las preguntas.");
  if (!(await perfilParaAccion())) return fallo("sin_sesion", "Inicia sesión para hacer tests.");
  const { data, error } = await (await clienteServidor()).rpc("corregir_test", { p_test: id, p_respuestas: datos.data.respuestas });
  if (error) {
    if (error.message.includes("demasiados_intentos")) return fallo("limite", "Has hecho este test 10 veces hoy. Vuelve mañana.");
    if (error.message.includes("no_disponible")) return fallo("no_disponible", "Este test no está disponible para ti ahora.");
    return fallo("error", "No hemos podido corregir el test. Inténtalo de nuevo.");
  }
  return { ok: true, datos: data as Correccion };
}

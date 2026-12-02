"use server";
// Carreras (mejora 17, 1 dic): empezar y responder. Solo llaman a las funciones de la base de datos con la sesión del
// alumno; el tiempo, la correcta y los puntos los controla el servidor (migración 202612020001, P7).
import { z } from "zod";
import { mensajeError, type Pregunta, type Respuesta } from "@/lib/carreras/juego";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const esquemaEmpezar = z.object({ modo: z.enum(["superviviente", "hardcore"]), nivel: z.number().int().min(1).max(3) });
const esquemaResponder = z.object({ partida: z.uuid(), opcion: z.number().int().min(-1).max(3) });

export async function empezarCarrera(modo: string, nivel: number): Promise<Resultado<{ partida: string; pregunta: Pregunta }>> {
  const d = esquemaEmpezar.safeParse({ modo, nivel });
  if (!d.success) return fallo("datos", "Ese nivel no existe.");
  const { data, error } = await (await clienteServidor()).rpc("carrera_empezar", { p_modo: d.data.modo, p_nivel: d.data.nivel });
  if (error || !data) return fallo("carrera", mensajeError(error?.message ?? ""));
  return { ok: true, datos: data as { partida: string; pregunta: Pregunta } };
}

// opcion -1: se acabó el tiempo en el navegador (el servidor también lo mide y decide)
export async function responderCarrera(partida: string, opcion: number): Promise<Resultado<Respuesta>> {
  const d = esquemaResponder.safeParse({ partida, opcion });
  if (!d.success) return fallo("datos", "Respuesta no válida.");
  const { data, error } = await (await clienteServidor()).rpc("carrera_responder", { p_partida: d.data.partida, p_opcion: d.data.opcion });
  if (error || !data) return fallo("carrera", mensajeError(error?.message ?? ""));
  return { ok: true, datos: data as Respuesta };
}

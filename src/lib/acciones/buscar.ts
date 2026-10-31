"use server";
// Buscador global (Fase 6 · A3b, plan técnico §3.6): clases (título, resumen y transcripción), Biblioteca y Sistemas.
// buscar() corre con la sesión y respeta clase_visible: lo que el alumno no tiene abierto no sale, ni su fragmento.
import { z } from "zod";
import { perfilParaAccion } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

export type Encontrado = { tipo: "clase" | "recurso" | "sistema"; titulo: string; enlace: string; fragmento: string | null };

export async function buscarTodo(q: string): Promise<Resultado<Encontrado[]>> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para buscar.");
  const texto = z.string().trim().min(2, "Escribe al menos 2 letras.").max(100, "Busca con menos de 100 letras.").safeParse(q);
  if (!texto.success) return fallo("datos", texto.error.issues[0]?.message ?? "Búsqueda no válida.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("buscar", { q: texto.data });
  if (error) return fallo("error", "No hemos podido buscar. Inténtalo de nuevo.");
  return { ok: true, datos: (data ?? []) as Encontrado[] };
}

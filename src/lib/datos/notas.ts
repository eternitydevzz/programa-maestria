// Mis notas (§7.11): las notas del alumno con su clase y su módulo, para agruparlas. Con la sesión: la RLS «mis notas»
// solo deja leer las suyas. Si una clase ya no la puede ver (módulo cerrado), su nota no sale (no hay a dónde enlazar).
import "server-only";
import { clienteServidor } from "@/lib/supabase/servidor";

export type MiNota = {
  claseId: string; texto: string; actualizada: string;
  clase: { num: string; titulo: string }; modulo: { codigo: string; titulo: string; slug: string; orden: number };
};

export async function leerMisNotas(alumnoId: string): Promise<MiNota[]> {
  const supabase = await clienteServidor();
  const { data, error } = await supabase
    .from("notas")
    .select("clase_id, texto, actualizada_en, clases(num, titulo, modulos(codigo, titulo, slug, orden))")
    .eq("alumno_id", alumnoId)
    .limit(1000);
  if (error) throw new Error(`No se pudieron leer tus notas: ${error.message}`);
  type F = { clase_id: string; texto: string; actualizada_en: string; clases: { num: string; titulo: string; modulos: MiNota["modulo"] | null } | null };
  return ((data ?? []) as unknown as F[])
    .filter((f) => f.clases?.modulos && f.texto.trim())
    .map((f) => ({
      claseId: f.clase_id, texto: f.texto, actualizada: f.actualizada_en,
      clase: { num: f.clases!.num, titulo: f.clases!.titulo }, modulo: f.clases!.modulos!,
    }))
    .sort((a, b) => a.modulo.orden - b.modulo.orden || a.clase.num.localeCompare(b.clase.num));
}

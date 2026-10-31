"use server";
// Niveles (Fase 8): «¿Mago o Maga?», la bienvenida (tour_visto), la celebración vista y, en el panel, emitir un
// certificado a mano y editar la tabla de niveles. Todas con la sesión: RLS y las funciones de 1001 deciden. Un alumno
// pausado no cambia nada (L3.9).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MENSAJE_PAUSADO, estaPausado, perfilParaAccion } from "@/lib/dal";
import { CLAVES_NIVEL, type ClaveNivel } from "@/lib/niveles/insignias";
import { esquemaNiveles } from "@/lib/niveles/niveles";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const tratamiento = z.enum(["masculino", "femenino"]);

// Se cambia en la bienvenida (paso 3) y en el Perfil
export async function guardarTratamiento(valor: string): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para guardar tu elección.");  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const t = tratamiento.safeParse(valor);
  if (!t.success) return fallo("datos", "Elige Mago o Maga.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update({ tratamiento: t.data }).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido guardar tu elección. Inténtalo de nuevo.");
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

// Terminar o saltar la bienvenida (con lo que eligió en el paso 3, si eligió)
export async function terminarBienvenida(valor: string | null): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const t = valor === null ? null : tratamiento.safeParse(valor);
  if (t && !t.success) return fallo("datos", "Elige Mago o Maga.");
  const supabase = await clienteServidor();
  const cambios = t ? { tour_visto: true, tratamiento: t.data } : { tour_visto: true };
  const { error } = await supabase.from("perfiles").update(cambios).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido guardar. Inténtalo de nuevo.");
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

// Perfil → «Ver la bienvenida otra vez»
export async function verBienvenidaOtraVez(): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const supabase = await clienteServidor();
  const { error } = await supabase.from("perfiles").update({ tour_visto: false }).eq("id", yo.id);
  if (error) return fallo("error", "No hemos podido abrir la bienvenida. Inténtalo de nuevo.");
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

// La celebración se cerró: no vuelve a salir (marca todos los suyos)
export async function celebracionVista(): Promise<Resultado> {
  const yo = await perfilParaAccion();
  if (!yo) return fallo("sin_sesion", "Inicia sesión para continuar.");  if (estaPausado(yo)) return fallo("pausado", MENSAJE_PAUSADO);
  const supabase = await clienteServidor();
  const { error } = await supabase.rpc("marcar_celebrado");
  if (error) return fallo("error", "No hemos podido guardar. Inténtalo de nuevo.");
  return { ok: true, datos: undefined };
}

// Panel → ficha del alumno: emitir a mano el certificado de un nivel (solo admin; la función lo comprueba otra vez)
export async function emitirCertificado(alumno: string, nivel: string): Promise<Resultado<{ nuevo: boolean }>> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede emitir certificados.");
  if (!z.uuid().safeParse(alumno).success || !CLAVES_NIVEL.includes(nivel as ClaveNivel)) return fallo("datos", "Alumno o nivel no válido.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("emitir_certificado", { p_alumno: alumno, p_nivel: nivel });
  if (error) return fallo("error", "No se ha podido emitir el certificado.");
  if (data) await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "emitir_certificado", objeto: `alumno:${alumno}`, antes: null, despues: { nivel } });
  revalidatePath("/admin/alumnos");
  return { ok: true, datos: { nuevo: Boolean(data) } };
}

// Panel → Ajustes → Niveles: nombres (m/f), puntos y requisitos extra. Se aplican desde el siguiente punto o la
// siguiente carga del alumno (los certificados ya emitidos se quedan).
export async function guardarNiveles(tabla: unknown): Promise<Resultado> {
  const yo = await perfilParaAccion("admin");
  if (!yo) return fallo("sin_permiso", "Solo el admin puede cambiar los niveles.");
  const x = esquemaNiveles.safeParse(tabla);
  if (!x.success) return fallo("datos", x.error.issues[0]?.message ?? "Tabla de niveles no válida.");
  const supabase = await clienteServidor();
  const { data: antes } = await supabase.from("ajustes").select("valor").eq("clave", "niveles").maybeSingle();
  const { error } = await supabase.from("ajustes").upsert({ clave: "niveles", valor: x.data, actualizado_por: yo.id, actualizado_en: new Date().toISOString() });
  if (error) return fallo("error", "No se han podido guardar los niveles.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "niveles", objeto: "ajustes:niveles", antes: antes?.valor ?? null, despues: x.data });
  revalidatePath("/", "layout");
  return { ok: true, datos: undefined };
}

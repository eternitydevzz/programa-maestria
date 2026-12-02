"use server";
// Mis tareas (mejora 15, contrato C7). El alumno marca y desmarca (solo 'hecha'); el equipo crea tareas a mano y
// revisa: aprobar, devolver, desmarcar o borrar. Todo con la sesión: RLS decide (alumno marca solo lo suyo; equipo todo).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { perfilParaAccion, tieneAcceso } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { fallo, type Resultado } from "@/lib/validacion";

const ref = z.object({ origen: z.enum(["clase", "manual"]), referencia: z.uuid() });

export async function marcarTarea(origen: "clase" | "manual", referencia: string, hecha: boolean): Promise<Resultado<{ hecha: boolean }>> {
  const d = ref.safeParse({ origen, referencia });
  if (!d.success) return fallo("datos", "Tarea no válida.");
  const yo = await perfilParaAccion("alumno");
  if (!yo) return fallo("sin_sesion", "Inicia sesión para marcar tus tareas.");
  if (!tieneAcceso(yo)) return fallo("pausado", "Tu acceso está pausado.");
  const supabase = await clienteServidor();
  const fila = { alumno_id: yo.id, ...d.data };
  const { error } = hecha
    ? await supabase.from("tareas_estado").upsert({ ...fila, estado: "hecha", fecha: new Date().toISOString(), revisado_por: null })
    : await supabase.from("tareas_estado").delete().match(fila).in("estado", ["hecha", "devuelta"]);
  if (error) return fallo("error", "No hemos podido guardar la tarea. Inténtalo de nuevo.");
  revalidatePath("/tareas");
  return { ok: true, datos: { hecha } };
}

const nueva = z.object({
  titulo: z.string().trim().min(2, "Escribe un título (2 letras como mínimo).").max(120, "Título demasiado largo (máximo 120)."),
  detalle: z.string().trim().max(2000, "Detalle demasiado largo (máximo 2.000)."),
  enlace: z.string().trim().max(500).refine((v) => !v || v.startsWith("https://") || v.startsWith("/"), "El enlace tiene que empezar por https:// o por /."),
  alumno: z.union([z.literal(""), z.uuid()]),
});

export async function crearTarea(_: unknown, form: FormData): Promise<Resultado<null> | null> {
  const yo = await perfilParaAccion("admin", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede crear tareas.");
  const d = nueva.safeParse({ titulo: form.get("titulo") ?? "", detalle: form.get("detalle") ?? "", enlace: form.get("enlace") ?? "", alumno: form.get("alumno") ?? "" });
  if (!d.success) return fallo("datos", d.error.issues[0]?.message ?? "Datos no válidos.");
  const supabase = await clienteServidor();
  const { data, error } = await supabase.from("tareas")
    .insert({ titulo: d.data.titulo, detalle: d.data.detalle, enlace: d.data.enlace || null, alumno_id: d.data.alumno || null, creada_por: yo.id }).select("id").single();
  if (error || !data) return fallo("error", "No se ha podido crear la tarea.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "tarea_crear", objeto: `tarea:${data.id}`, despues: d.data });
  revalidatePath("/admin/tareas");
  return { ok: true, datos: null };
}

export async function borrarTareaManual(id: string): Promise<Resultado<null>> {
  if (!z.uuid().safeParse(id).success) return fallo("datos", "Tarea no válida.");
  const yo = await perfilParaAccion("admin", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede borrar tareas.");
  const supabase = await clienteServidor();
  const { error } = await supabase.from("tareas").delete().eq("id", id);
  if (error) return fallo("error", "No se ha podido borrar la tarea.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: "tarea_borrar", objeto: `tarea:${id}` });
  revalidatePath("/admin/tareas");
  return { ok: true, datos: null };
}

// aprobar · devolver (a revisión) · desmarcar (como si no la hubiera marcado) · borrar (desaparece de su lista)
const decision = z.object({ alumno: z.uuid(), origen: z.enum(["clase", "manual"]), referencia: z.uuid(), que: z.enum(["aprobar", "devolver", "desmarcar", "borrar"]) });

export async function revisarTarea(alumno: string, origen: "clase" | "manual", referencia: string, que: "aprobar" | "devolver" | "desmarcar" | "borrar"): Promise<Resultado<null>> {
  const d = decision.safeParse({ alumno, origen, referencia, que });
  if (!d.success) return fallo("datos", "Decisión no válida.");
  const yo = await perfilParaAccion("admin", "revisor");
  if (!yo) return fallo("sin_permiso", "Solo el equipo puede revisar tareas.");
  const supabase = await clienteServidor();
  const fila = { alumno_id: d.data.alumno, origen: d.data.origen, referencia: d.data.referencia };
  const estado = { aprobar: "aprobada", devolver: "devuelta", borrar: "borrada", desmarcar: null }[d.data.que];
  const { error } = estado
    ? await supabase.from("tareas_estado").upsert({ ...fila, estado, revisado_por: yo.id, fecha: new Date().toISOString() })
    : await supabase.from("tareas_estado").delete().match(fila);
  if (error) return fallo("error", "No se ha podido guardar la decisión.");
  await clienteAdmin().from("auditoria").insert({ quien: yo.id, accion: `tarea_${d.data.que}`, objeto: `tarea:${d.data.origen}:${d.data.referencia}:${d.data.alumno}` });
  revalidatePath("/admin/tareas");
  return { ok: true, datos: null };
}

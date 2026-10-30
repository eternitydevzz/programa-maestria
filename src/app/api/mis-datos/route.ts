// Descargar mis datos (§16 del plan; técnico §9): JSON con perfil, progreso, notas, entregables, puntos, notificaciones y
// preguntas a Maestro. Con la sesión del alumno: RLS solo da lo suyo.
import { usuarioActual } from "@/lib/dal";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET(): Promise<Response> {
  const yo = await usuarioActual();
  if (!yo) return new Response("Inicia sesión", { status: 401 });
  const supabase = await clienteServidor();
  const [perfil, progreso, notas, entregables, puntos, notificaciones, preguntas] = await Promise.all([
    supabase.from("perfiles").select("nombre, email, whatsapp, tratamiento, zona_horaria, plan, estado, fecha_alta, acceso_hasta, avisos_email, creado_en").eq("id", yo.id).maybeSingle(),
    supabase.from("progreso").select("completada_en, clases(num, titulo, modulos(codigo))").eq("alumno_id", yo.id),
    supabase.from("notas").select("texto, actualizada_en, clases(num, titulo, modulos(codigo))").eq("alumno_id", yo.id),
    supabase.from("entregables").select("texto, enlace, estado, feedback, creado_en, revisado_en, clases(num, titulo, modulos(codigo))").eq("alumno_id", yo.id),
    supabase.from("puntos").select("motivo, puntos, fecha").eq("alumno_id", yo.id),
    supabase.from("notificaciones").select("tipo, texto, fecha, leida").eq("alumno_id", yo.id),
    supabase.from("preguntas_maestro").select("pregunta, fuente, fecha").eq("alumno_id", yo.id),
  ]);
  const datos = {
    descargado_en: new Date().toISOString(),
    perfil: perfil.data, progreso: progreso.data ?? [], notas: notas.data ?? [], entregables: entregables.data ?? [],
    puntos: puntos.data ?? [], notificaciones: notificaciones.data ?? [], preguntas_a_maestro: preguntas.data ?? [],
  };
  return new Response(JSON.stringify(datos, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="mis-datos-codigo-maestria.json"', "Cache-Control": "no-store" },
  });
}

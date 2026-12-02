// Aviso del día 50 de cada temporada de Carreras (mejora 17, D14 y D16; Q2 resuelta con lo recomendado el 1 dic): a los
// admins activos, en la campanita de la app (notificaciones, contrato C4). Claude no se despierta solo: el aviso dice que
// abran una sesión para crear las 360 preguntas de la temporada siguiente. Lo lanza el cron diario «carreras».
import "server-only";
import { hoyNY } from "@/lib/horario";
import { clienteAdmin } from "@/lib/supabase/admin";

export const TIPO_AVISO = "carreras_dia50";

// Día de la temporada (1 el día que empieza), con fechas AAAA-MM-DD de Nueva York
export const diaDeTemporada = (empieza: string, hoy: string): number =>
  Math.round((Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${empieza}T12:00:00Z`)) / 86_400_000) + 1;

export const textoAviso = (numero: number, termina: string): string =>
  `Carreras: la temporada ${numero} acaba el ${termina}. Abre una sesión con Claude para crear las 360 preguntas de la temporada ${numero + 1}; Cristian las aprueba antes de abrirla.`;

export async function avisoPreguntasCarreras(ahora = new Date()): Promise<{ avisados: number }> {
  const admin = clienteAdmin();
  const hoy = hoyNY(ahora);
  const { data: t, error } = await admin.from("carreras_temporadas").select("numero, empieza, termina").lte("empieza", hoy).gte("termina", hoy).order("numero", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(`carreras: ${error.message}`);
  if (!t || diaDeTemporada(t.empieza as string, hoy) !== 50) return { avisados: 0 };
  // Si la siguiente ya tiene sus preguntas cargadas, no hace falta avisar
  const { count: siguiente } = await admin.from("carreras_temporadas").select("numero", { count: "exact", head: true }).eq("numero", (t.numero as number) + 1);
  if (siguiente) return { avisados: 0 };
  const { data: admins } = await admin.from("perfiles").select("id").eq("rol", "admin").eq("estado", "activo");
  const texto = textoAviso(t.numero as number, t.termina as string);
  // Una sola vez por admin y temporada, aunque el cron corra dos veces
  const { data: ya } = await admin.from("notificaciones").select("alumno_id").eq("tipo", TIPO_AVISO).eq("texto", texto);
  const avisados = new Set((ya ?? []).map((n) => n.alumno_id as string));
  const nuevos = (admins ?? []).filter((a) => !avisados.has(a.id as string)).map((a) => ({ alumno_id: a.id, tipo: TIPO_AVISO, texto, enlace: "/carreras" }));
  if (nuevos.length) {
    const { error: e } = await admin.from("notificaciones").insert(nuevos);
    if (e) throw new Error(`carreras: ${e.message}`);
  }
  return { avisados: nuevos.length };
}

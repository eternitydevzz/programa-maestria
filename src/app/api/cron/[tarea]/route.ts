// Crons de Vercel (plan técnico §8.2), protegidos con CRON_SECRET (Vercel lo manda en «Authorization: Bearer …»).
// Fase 1B: «emails» (cola) y «accesos» (impagos y fechas de fin). Fase 4: «drip» (módulo nuevo abierto). Fase 5:
// avisos de fin de acceso (14, 15, 18 y 23) dentro de «accesos», e «inactivos» (13).
// Fase C: «ghl» (cola eventos_ghl → webhook). Cada uno guarda su última ejecución en ajustes.crons.
import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { enviarPendientesGHL } from "@/lib/ghl/enviar";
import { enviarPendientes } from "@/lib/correo/enviar";
import { encolarEmail } from "@/lib/correo/enviar";
import { avisosAntesDelFin, avisosDelCorte, avisosDirectos, inactivos } from "@/lib/correo/avisos";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import { avisoPreguntasCarreras } from "@/lib/carreras/aviso";

export const maxDuration = 60;

function autorizado(req: Request): boolean {
  const secreto = entorno().CRON_SECRET;
  const llega = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!secreto || !llega) return false;
  const a = Buffer.from(llega);
  const b = Buffer.from(secreto);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Impago con más de 1 día → pausado (email 5). Acceso con fecha de fin pasada → pausado.
async function accesos() {
  const admin = clienteAdmin();
  const haceUnDia = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: impagos } = await admin
    .from("suscripciones")
    .select("id, alumno_id, impago_desde, perfiles!inner(nombre, email, estado)")
    .lt("impago_desde", haceUnDia)
    .eq("perfiles.estado", "aviso_impago");
  let pausados = 0;
  for (const s of (impagos ?? []) as unknown as { alumno_id: string; impago_desde: string; perfiles: { nombre: string; email: string } }[]) {
    await admin.from("perfiles").update({ estado: "pausado" }).eq("id", s.alumno_id).eq("estado", "aviso_impago");
    await encolarEmail(5, s.perfiles.email, `5:${s.alumno_id}:${s.impago_desde}`, { nombre: s.perfiles.nombre });
    pausados++;
  }
  // Fin del completo, de una cancelación al final del periodo o de un acceso gratis → pausado + email 15 o 23
  const { data: vencidos } = await admin
    .from("perfiles")
    .update({ estado: "pausado" })
    .in("estado", ["activo", "cancela_al_final"])
    .eq("rol", "alumno")
    .lt("acceso_hasta", new Date().toISOString())
    .select("id");
  const emailsCorte = await avisosDelCorte((vencidos ?? []).map((v) => v.id as string));
  // Antes del fin: email 14 (15 y 7 días, también en la plataforma) y 18 (acceso gratis, 7 días)
  const antes = await avisosAntesDelFin();
  return { pausados_por_impago: pausados, pausados_por_fecha: vencidos?.length ?? 0, emails_corte: emailsCorte, ...antes };
}

// Cada hora: módulos que el drip acaba de abrir a cada alumno (en su zona) → notificación + email 9 en la cola.
// La base de datos decide a quién y no repite (avisar_modulos_abiertos(), migración 0504); el cron «emails» los envía.
async function drip() {
  const { data, error } = await clienteAdmin().rpc("avisar_modulos_abiertos");
  if (error) throw new Error(`drip: ${error.message}`);
  return { avisados: data as number };
}

// Diario: 7 días sin entrar → email 13 (una vez por racha) y evento «inactivo» en la cola de GHL. Sin entrada en
// vercel.json hasta la Fase C (Cristian, 31 oct): se lanza a mano en local
// Diario: niveles que dependen de los días (Club con 60 y 120 días) aunque el alumno no entre (Fase 8)
async function niveles() {
  const { data, error } = await clienteAdmin().rpc("revisar_niveles_todos");
  if (error) throw new Error(`niveles: ${error.message}`);
  return { certificados_nuevos: data as number };
}

// Diario (L3.5): borra los límites vencidos y las solicitudes sin verificar de más de 7 días (limpiar_tablas(), 1301)
async function limpieza() {
  const { data, error } = await clienteAdmin().rpc("limpiar_tablas");
  if (error) throw new Error(`limpieza: ${error.message}`);
  return data as { limites: number; solicitudes: number };
}

// La Biblioteca acaba de importarse (Action «Sincronizar con Programa» de biblioteca-maestria): su caché remota se
// marca caducada y la siguiente visita la lee de nuevo de la base (expire 0: nadie ve la vieja después de importar)
async function biblioteca() {
  revalidateTag("biblioteca", { expire: 0 });
  return { caducada: "biblioteca" };
}

// Contenido cambiado fuera del editor (por ejemplo, un script del equipo con la clave de servicio): caduca la caché del
// catálogo para que los alumnos vean los títulos nuevos (2 dic, títulos de M01). Sin cron en vercel.json: se llama a mano
async function contenido() {
  revalidateTag("contenido", { expire: 0 });
  return { caducada: "contenido" };
}

// carreras (mejora 17): el día 50 de cada temporada avisa a los admins de que preparen las preguntas de la siguiente
const TAREAS: Record<string, () => Promise<unknown>> = { biblioteca, contenido, emails: enviarPendientes, accesos, drip, inactivos: () => inactivos(), directos: () => avisosDirectos(), niveles, limpieza, ghl: enviarPendientesGHL, carreras: () => avisoPreguntasCarreras() };

export async function GET(req: Request, ctx: RouteContext<"/api/cron/[tarea]">): Promise<Response> {
  if (!autorizado(req)) return new Response("No autorizado", { status: 401 });
  const { tarea } = await ctx.params;
  const hacer = TAREAS[tarea];
  if (!hacer) return new Response("No encontrado", { status: 404 });
  const inicio = Date.now();
  const resultado = await hacer();
  const admin = clienteAdmin();
  const { data } = await admin.from("ajustes").select("valor").eq("clave", "crons").maybeSingle();
  await admin.from("ajustes").upsert({ clave: "crons", valor: { ...(data?.valor as object), [tarea]: new Date().toISOString() } });
  console.info(JSON.stringify({ ruta: `cron/${tarea}`, resultado, ms: Date.now() - inicio }));
  return Response.json({ ok: true, datos: resultado });
}

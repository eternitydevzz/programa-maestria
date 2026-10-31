// Simulador de ventas (técnico §8.7): empezar una llamada (gasta 1 de las 5 del día), hablar con el cliente simulado (en
// inglés), pedir ayuda y terminar con la evaluación (en español). Solo el programa completo con acceso; origen comprobado
// (técnico §9). Sin ANTHROPIC_API_KEY responde «aún no conectado» ANTES de gastar una llamada (se prueba en la Fase C).
// Las llamadas se escriben con la clave del servidor después de comprobar que son del alumno.
import { esClub, tieneAcceso, usuarioActual } from "@/lib/dal";
import { mismoOrigen } from "@/lib/pagos/origen";
import { ayuda, evaluar, respuestaPersonaje, simuladorConectado } from "@/lib/simulador/claude";
import { escenarioListo, esquemaPeticion, puedeSeguir, type Escenario, type Objetivo, type Turno } from "@/lib/simulador/reglas";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const maxDuration = 120;

const fallo = (status: number, codigo: string, mensaje: string) => Response.json({ ok: false, error: { codigo, mensaje } }, { status });
const bien = (datos: unknown) => Response.json({ ok: true, datos });

export async function POST(req: Request): Promise<Response> {
  if (!mismoOrigen(req)) return fallo(403, "origen", "Petición no permitida.");
  const yo = await usuarioActual();
  if (!yo) return fallo(401, "sin_sesion", "Inicia sesión para usar el Simulador.");
  if (yo.rol !== "alumno" || !tieneAcceso(yo) || esClub(yo)) return fallo(403, "no_permitido", "El Simulador está en el programa completo.");
  const p = esquemaPeticion.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fallo(400, "datos", p.error.issues[0]?.message ?? "Petición no válida.");
  if (!simuladorConectado()) return fallo(503, "sin_conectar", "El Simulador aún no está conectado a la IA. Muy pronto podrás practicar aquí.");

  const supabase = await clienteServidor();
  const admin = clienteAdmin();
  try {
    if (p.data.accion === "empezar") {
      const { data: e } = await supabase.from("simulador_escenarios").select("id, nombre, negocio, ciudad, dificultad, textos").eq("id", p.data.escenarioId).maybeSingle();
      if (!e) return fallo(404, "no_existe", "Ese escenario no existe.");
      if (!escenarioListo(e as Escenario)) return fallo(409, "sin_textos", "Este escenario todavía no está listo. Elige otro.");
      const { data: quedan, error } = await supabase.rpc("consumir_llamada_simulador");
      if (error) return fallo(403, "no_permitido", "El Simulador está en el programa completo.");
      if (quedan === -1) return fallo(429, "limite", "Has hecho tus llamadas de hoy. Vuelve mañana.");
      const saludo = await respuestaPersonaje(e as Escenario, p.data.objetivo, [], yo.id);
      const turnos: Turno[] = [{ rol: "cliente", texto: saludo }];
      const { data: ll } = await admin.from("simulador_llamadas").insert({ alumno_id: yo.id, escenario_id: e.id, objetivo: p.data.objetivo, transcripcion: turnos }).select("id").single();
      return bien({ llamadaId: ll?.id, turnos, quedan });
    }

    // Las demás acciones: una llamada suya
    const { data: ll } = await admin.from("simulador_llamadas")
      .select("id, alumno_id, objetivo, transcripcion, terminada, simulador_escenarios(id, nombre, negocio, ciudad, dificultad, textos)")
      .eq("id", p.data.llamadaId).maybeSingle();
    if (!ll || ll.alumno_id !== yo.id) return fallo(404, "no_existe", "Esa llamada no existe.");
    const turnos = (ll.transcripcion ?? []) as Turno[];
    const escenario = ll.simulador_escenarios as unknown as Escenario;
    const sigue = puedeSeguir(turnos, ll.terminada);

    if (p.data.accion === "mensaje") {
      if (!sigue.si) return fallo(409, sigue.motivo, sigue.motivo === "terminada" ? "Esta llamada ya terminó." : "Has llegado al máximo de mensajes: termina la llamada para ver tu evaluación.");
      const conAlumno: Turno[] = [...turnos, { rol: "alumno", texto: p.data.texto }];
      const respuesta = await respuestaPersonaje(escenario, ll.objetivo as Objetivo, conAlumno, yo.id);   // si falla, no se guarda nada
      const nuevos: Turno[] = [...conAlumno, { rol: "cliente", texto: respuesta }];
      await admin.from("simulador_llamadas").update({ transcripcion: nuevos }).eq("id", ll.id);
      return bien({ turnos: nuevos });
    }
    if (p.data.accion === "ayuda") {
      if (ll.terminada) return fallo(409, "terminada", "Esta llamada ya terminó.");
      return bien({ ayuda: await ayuda(turnos, yo.id) });
    }
    // terminar
    if (ll.terminada) return fallo(409, "terminada", "Esta llamada ya terminó.");
    const evaluacion = await evaluar(turnos, yo.id);
    await admin.from("simulador_llamadas").update({ evaluacion, terminada: true }).eq("id", ll.id);
    return bien({ evaluacion });
  } catch (e) {
    console.error(JSON.stringify({ ruta: "api/simulador", accion: p.data.accion, alumno: yo.id, error: (e as Error).message }));
    return fallo(502, "ia", "La IA no ha respondido. Inténtalo de nuevo en un momento.");
  }
}

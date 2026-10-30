// Maestro: chat con Claude que conoce el mapa del programa. Devuelve el texto en streaming.
import Anthropic from "@anthropic-ai/sdk";
import { leerPrograma, leerSistemas } from "@/lib/datos";
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { clasesDe } from "@/lib/tipos";

const MODELO = "claude-opus-5-5";
const MAX_MENSAJES = 30;
const MAX_CARACTERES = 4000;

type Mensaje = { role: "user" | "assistant"; content: string };

// Valida lo que llega del navegador: solo turnos de texto, con límites, y el último del alumno
function validar(cuerpo: unknown): Mensaje[] | null {
  const lista = (cuerpo as { messages?: unknown })?.messages;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > MAX_MENSAJES) return null;
  const limpios = lista.filter(
    (m): m is Mensaje =>
      (m?.role === "user" || m?.role === "assistant") &&
      typeof m?.content === "string" &&
      m.content.trim().length > 0 &&
      m.content.length <= MAX_CARACTERES,
  );
  if (limpios.length !== lista.length || limpios.at(-1)?.role !== "user") return null;
  return limpios.map(({ role, content }) => ({ role, content }));
}

// Mapa del programa en texto. No lleva fechas ni nada variable para que la caché funcione.
async function mapaDelPrograma(): Promise<string> {
  const [{ modulos, bonus }, { sistemas }] = await Promise.all([leerPrograma(), leerSistemas()]);
  const mods = modulos.map((m) => {
    const clases = clasesDe(m)
      .map((c) => `  - Clase ${c.num}: ${c.titulo}${c.activo ? ` → activo: ${c.activo}` : ""}${c.tipo === "recurso" ? " (recurso)" : ""}`)
      .join("\n");
    return `${m.codigo} · ${m.titulo} (Fase ${m.fase}, ${m.semanas}, ${m.totalClases} clases)\n${clases}`;
  });
  const extra = bonus.map((b) => `${b.codigo} · ${b.titulo} (Bonus, ${b.semanas})`);
  const sis = sistemas.map((s) => `- ${s.nombre} (${s.nivel}, ${s.tiempo}, ${s.stack.join(", ")}): ${s.descripcion}`);
  return [
    "MÓDULOS",
    ...mods,
    ...extra,
    "",
    "SISTEMAS LISTOS PARA REPLICAR (sección Sistemas)",
    ...sis,
    "",
    "DIRECTOS SEMANALES (sección Calendario), siempre a las 7:00 PM:",
    "- Lunes: Consigue más clientes (captación)",
    "- Miércoles: Sesión técnica",
    "- Viernes: Preguntas y respuestas",
  ].join("\n");
}

const INSTRUCCIONES = `Eres Maestro, el tutor del Sistema MaestrIA 2X de Código MaestrIA: un programa de 24 semanas para aprender a instalar sistemas de IA y venderlos a negocios.
Ayudas al alumno a ubicarse: qué módulo o clase ver, qué activo se lleva de cada clase, qué entregar, qué sistema usar y cuándo son los directos.
Responde en español neutro, tratando al alumno de tú (nunca uses voseo ni regionalismos), breve y directo (unas 120 palabras salvo que pida detalle), con listas cortas cuando ayuden. Usa **negrita** solo para lo clave.
Cuando nombres un módulo, escribe su código (por ejemplo M04) porque la plataforma lo convierte en enlace.
Básate solo en el mapa del programa de abajo. Si algo no está ahí, dilo y sugiere preguntarlo en la Comunidad o en el directo de los viernes. No inventes clases, fechas ni precios.`;

export async function POST(req: Request): Promise<Response> {
  // Segunda comprobación además del proxy: cada llamada gasta créditos de Anthropic
  const yo = await usuarioActual();
  if (!yo) return new Response("Inicia sesión para hablar con Maestro.", { status: 401 });
  if (!tieneAcceso(yo)) return new Response("Tu acceso está pausado.", { status: 403 });
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response("Maestro no está configurado: falta ANTHROPIC_API_KEY en las variables de entorno.", { status: 503 });
  }
  const mensajes = validar(await req.json().catch(() => null));
  if (!mensajes) return new Response("Mensaje no válido.", { status: 400 });

  const client = new Anthropic();
  const mapa = await mapaDelPrograma();
  const stream = client.beta.messages.stream({
    model: MODELO,
    max_tokens: 4000,
    output_config: { effort: "low" }, // chat: respuestas rápidas
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // si el modelo declina, la API reintenta con el modelo recomendado
    system: [{ type: "text", text: `${INSTRUCCIONES}\n\n${mapa}`, cache_control: { type: "ephemeral" } }],
    messages: mensajes,
  });

  const codificador = new TextEncoder();
  const cuerpo = new ReadableStream<Uint8Array>({
    async start(control) {
      try {
        for await (const evento of stream) {
          if (evento.type === "content_block_delta" && evento.delta.type === "text_delta") {
            control.enqueue(codificador.encode(evento.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          control.enqueue(codificador.encode("\n\nNo puedo responder a eso. Prueba a reformular la pregunta o llévala al directo del viernes."));
        }
      } catch (error) {
        const detalle = error instanceof Anthropic.APIError ? `(${error.status ?? "sin conexión"})` : "";
        console.error("Maestro: fallo al llamar a Claude", error);
        control.enqueue(codificador.encode(`\n\nMaestro no pudo responder ahora ${detalle}. Prueba de nuevo en un momento.`));
      } finally {
        control.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(cuerpo, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

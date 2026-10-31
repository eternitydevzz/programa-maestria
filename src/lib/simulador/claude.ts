// Las tres llamadas a Claude del Simulador (técnico §8.7): personaje, ayuda y evaluación. Sin ANTHROPIC_API_KEY no hay
// simulador de respuestas (Cristian, 31 oct: se prueba con la clave en la Fase C): la ruta avisa antes de gastar una llamada.
// Cada respuesta se apunta en generaciones_ia con su herramienta y el alumno (de ahí sale Panel → IA).
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { apuntarGeneracion, type Herramienta } from "@/lib/ia/apunte";
import { esModeloConocido } from "@/lib/ia/precios";
import {
  esquemaEvaluacion, INSTRUCCIONES_AYUDA, INSTRUCCIONES_EVALUACION, instruccionesPersonaje, mensajesConversacion, transcripcionTexto,
  type Escenario, type Evaluacion, type Objetivo, type Turno,
} from "@/lib/simulador/reglas";
import { clienteAdmin } from "@/lib/supabase/admin";

export const simuladorConectado = (): boolean => Boolean(process.env.ANTHROPIC_API_KEY);

async function modelo(): Promise<string> {
  const { data } = await clienteAdmin().from("ajustes").select("valor").eq("clave", "ia_modelo_simulador").maybeSingle();
  const m = z.string().safeParse(data?.valor).data ?? "claude-sonnet-5-5";
  if (!esModeloConocido(m) || m === "simulador") throw new Error(`El modelo «${m}» de ajustes.ia_modelo_simulador no tiene precio en src/lib/ia/precios.ts.`);
  return m;
}

type Uso = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
const apuntar = (herramienta: Herramienta, servido: string, pedido: string, u: Uso, alumnoId: string) =>
  apuntarGeneracion({
    herramienta, modelo: esModeloConocido(servido) ? servido : pedido, alumnoId,
    uso: { tokensIn: u.input_tokens, tokensOut: u.output_tokens, cacheLectura: u.cache_read_input_tokens ?? 0, cacheEscritura: u.cache_creation_input_tokens ?? 0 },
  });

const textoDe = (r: Anthropic.Message) => r.content.filter((b) => b.type === "text").map((b) => (b as Anthropic.TextBlock).text).join("").trim();

// El cliente contesta (en inglés). Si es el primer turno, abre él la llamada
export async function respuestaPersonaje(e: Escenario, objetivo: Objetivo, turnos: Turno[], alumnoId: string): Promise<string> {
  const m = await modelo();
  const mensajes = mensajesConversacion(turnos);
  const r = await new Anthropic().messages.create({
    model: m, max_tokens: 400,
    // El escenario es el mismo en toda la llamada: en caché (como Maestro)
    system: [{ type: "text", text: instruccionesPersonaje(e, objetivo), cache_control: { type: "ephemeral" } }],
    messages: mensajes,
  });
  await apuntar("simulador_personaje", r.model, m, r.usage, alumnoId);
  return textoDe(r) || "Sorry, could you repeat that?";
}

export async function ayuda(turnos: Turno[], alumnoId: string): Promise<string> {
  const m = await modelo();
  const r = await new Anthropic().messages.create({
    model: m, max_tokens: 300, system: INSTRUCCIONES_AYUDA,
    messages: [{ role: "user", content: `<llamada>\n${transcripcionTexto(turnos)}\n</llamada>` }],
  });
  await apuntar("simulador_ayuda", r.model, m, r.usage, alumnoId);
  return textoDe(r);
}

export async function evaluar(turnos: Turno[], alumnoId: string): Promise<Evaluacion> {
  const m = await modelo();
  const r = await new Anthropic().beta.messages.parse({
    model: m, max_tokens: 2000, system: INSTRUCCIONES_EVALUACION,
    messages: [{ role: "user", content: `<llamada>\n${transcripcionTexto(turnos)}\n</llamada>` }],
    output_config: { format: betaZodOutputFormat(esquemaEvaluacion) },
  });
  await apuntar("simulador_evaluacion", r.model, m, r.usage, alumnoId);
  const v = esquemaEvaluacion.safeParse(r.parsed_output);
  if (r.stop_reason === "refusal" || !v.success) throw new Error("La evaluación de la IA no es válida.");
  return v.data;
}

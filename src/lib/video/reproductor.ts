// Mini reproductor (Cristian, 1 nov). Next 16 no quita la página de la que sales: la esconde con <Activity>
// (docs de Next, «preserving-ui-state»), así que un iframe de vídeo en la clase seguía sonando escondido y se sumaban
// varios. Ahora hay un solo reproductor en el marco de la app: en la clase se ve en su sitio y, si sales mientras suena,
// sigue en pequeño abajo a la derecha. Con el iframe de Bunny se habla por player.js (su pjs-implementation.js).
// Funciones puras: se prueban con Vitest.

const ORIGENES_BUNNY = new Set(["https://iframe.mediadelivery.net", "https://player.mediadelivery.net"]);

export function mensajePlayerjs(method: string, value?: unknown, listener?: string): string {
  return JSON.stringify({ context: "player.js", version: "0.0.11", method, ...(value !== undefined && { value }), ...(listener && { listener }) });
}

// Solo lo que manda el reproductor de Bunny; el resto de mensajes de la página se ignora
export function leerEventoPlayerjs(data: unknown, origen: string): { evento: string; valor: unknown } | null {
  if (!ORIGENES_BUNNY.has(origen)) return null;
  let d: unknown = data;
  if (typeof d === "string") {
    try { d = JSON.parse(d); } catch { return null; }
  }
  if (!d || typeof d !== "object") return null;
  const m = d as { context?: unknown; event?: unknown; value?: unknown };
  if (m.context !== "player.js" || typeof m.event !== "string") return null;
  return { evento: m.event, valor: m.value };
}

// Bunny contesta a «getPaused» pero no avisa solo de «play» (comprobado en Chrome real, 1 nov). Al salir de la clase se
// le pregunta: sonando → mini; en pausa → se cierra; sin respuesta → mini (el alumno lo cierra con ✕)
export function alSalirDeLaClase(enPausa: boolean | null): "mini" | "cerrado" {
  return enPausa === true ? "cerrado" : "mini";
}

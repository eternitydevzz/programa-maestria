// «Enviarme una prueba» (Panel → Ajustes → Emails): el email sale con «[Prueba]» delante del asunto para que no se
// confunda con uno de verdad. Sin dependencias de servidor: se prueba con Vitest.
export const MARCA_PRUEBA = "_prueba";

export function asuntoPrueba(asunto: string): string {
  return asunto.startsWith("[Prueba] ") ? asunto : `[Prueba] ${asunto}`;
}

// Lo que se manda al webhook de GHL (Cristian, 1 nov): solo el alta y los cambios de acceso (pago fallido, pausado,
// baja), con los mismos 8 campos del test que guardó en GHL. Los demás tipos de la cola no se envían.
export const TIPOS_GHL = ["alta", "acceso"] as const;

const EVENTO_DE_ESTADO: Record<string, string> = { aviso_impago: "pago_fallido", pausado: "pausado", baja: "baja" };

export type PayloadGHL = { evento: string; email: string; nombre: string; whatsapp: string; plan: string; origen: string; fecha: string; fuente: string };

export function payloadGHL(tipo: string, datos: Record<string, unknown>, fecha: string): PayloadGHL | null {
  const evento = tipo === "alta" ? "alta" : tipo === "acceso" ? EVENTO_DE_ESTADO[String(datos.estado)] : undefined;
  if (!evento) return null;
  const texto = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    evento, email: texto(datos.email), nombre: texto(datos.nombre), whatsapp: texto(datos.whatsapp), plan: texto(datos.plan),
    origen: texto(datos.origen), fecha, fuente: "programa-maestria",
  };
}

// El motivo que se guarda en eventos_ghl si GHL no acepta el envío: el código y lo que contesta (3 nov: sin el texto no se
// veía que el 422 era «COMPANY does not have enough funds», falta de saldo en GHL). Sin saltos de línea y corto.
export function motivoErrorGHL(estado: number, cuerpo: string): string {
  const texto = cuerpo.replace(/\s+/g, " ").trim().slice(0, 300);
  return texto ? `GHL respondió ${estado}: ${texto}` : `GHL respondió ${estado}`;
}

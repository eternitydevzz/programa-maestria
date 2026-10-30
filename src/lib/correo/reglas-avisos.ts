// Cuándo toca cada aviso de fin de acceso (plan §5.7, emails 14 y 18) y cuándo alguien está inactivo (email 13).
// Sin dependencias de servidor: se prueba con Vitest. La clave única de la cola evita repetir un mismo aviso.
const DIA = 86_400_000;

// Email 14: 15 y 7 días antes del fin del completo (dos envíos). Devuelve qué envío toca y los días que quedan
export function avisoFinCompleto(accesoHasta: string, ahora = Date.now()): { envio: "15" | "7"; dias: number } | null {
  const quedan = (new Date(accesoHasta).getTime() - ahora) / DIA;
  if (!(quedan > 0)) return null;
  const dias = Math.ceil(quedan);
  if (quedan <= 7) return { envio: "7", dias };
  if (quedan <= 15) return { envio: "15", dias };
  return null;
}

// Email 18: 7 días antes del fin de un acceso gratis
export function avisoFinGratis(accesoHasta: string, ahora = Date.now()): boolean {
  const quedan = (new Date(accesoHasta).getTime() - ahora) / DIA;
  return quedan > 0 && quedan <= 7;
}

// Email 13: 7 días sin entrar. Una vez por racha: la racha se reconoce por el día de su último acceso
export function rachaInactiva(ultimoAcceso: string | null, ahora = Date.now()): string | null {
  if (!ultimoAcceso) return null;
  const t = new Date(ultimoAcceso).getTime();
  return ahora - t >= 7 * DIA ? new Date(t).toISOString().slice(0, 10) : null;
}

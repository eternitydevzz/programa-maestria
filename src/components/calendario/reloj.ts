// Reloj y zona del navegador para las cuentas atrás (Inicio y Comunidad): null en el servidor, luego cada segundo.
// La instantánea se guarda por segundo para que React reciba siempre el mismo objeto entre avisos.
import { useSyncExternalStore } from "react";

let reloj: { segundo: number; fecha: Date } = { segundo: -1, fecha: new Date(0) };
function leerReloj(): Date {
  const segundo = Math.floor(Date.now() / 1000);
  if (segundo !== reloj.segundo) reloj = { segundo, fecha: new Date(segundo * 1000) };
  return reloj.fecha;
}
function suscribirReloj(aviso: () => void) {
  const id = setInterval(aviso, 1000);
  return () => clearInterval(id);
}
export const useAhora = (): Date | null => useSyncExternalStore(suscribirReloj, leerReloj, () => null);

const leerZona = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
export const useZona = (): string | null => useSyncExternalStore(() => () => {}, leerZona, () => null);


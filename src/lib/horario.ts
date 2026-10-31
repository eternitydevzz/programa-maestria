// Fechas en hora de Nueva York (las fechas de fin y de inicio que elige el admin), con su horario de verano.

// Desfase de una zona en un instante, en minutos (Nueva York: -300 en invierno, -240 en verano)
export function desfaseMinutos(zona: string, instante: Date): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(instante);
  const n = (t: string) => Number(partes.find((p) => p.type === t)?.value);
  const comoUTC = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return Math.round((comoUTC - instante.getTime()) / 60_000);
}

// «AAAA-MM-DD» a una hora local de Nueva York → instante UTC
export function enNuevaYork(fecha: string, hora: string): Date {
  const aprox = new Date(`${fecha}T${hora}Z`);
  const desfase = desfaseMinutos("America/New_York", aprox);
  return new Date(aprox.getTime() - desfase * 60_000);
}

export const finDelDiaNY = (fecha: string): Date => enNuevaYork(fecha, "23:59:59");
export const inicioDelDiaNY = (fecha: string): Date => enNuevaYork(fecha, "00:00:00");

// «Hoy» en Nueva York como «AAAA-MM-DD» (no el día UTC, que a partir de las 19:00/20:00 de Nueva York ya es mañana)
export const hoyNY = (ahora: Date = new Date()): string => ahora.toLocaleDateString("en-CA", { timeZone: "America/New_York" });

// Fecha corta («31 oct») en hora de Nueva York: igual en el servidor (UTC) y en el navegador (L4)
export const fechaCortaNY = (iso: string): string => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "America/New_York" });

// Cálculos de fechas y del descuento al subir de plan (plan principal §2.1 y §5.2). Sin dependencias: se prueban con Vitest.

// Descuento al pasar del Club al completo:
// - Club mensual: lo que pagó del último mes ($47), entero.
// - Club anual: la parte del año que no ha usado = pagado × días que quedan / días del periodo (redondeado a céntimos).
export function descuentoSubida(d: { periodo: "mensual" | "anual"; pagadoCentimos: number; inicio: Date; fin: Date; ahora: Date }): number {
  if (d.pagadoCentimos <= 0) return 0;
  if (d.periodo === "mensual") return d.pagadoCentimos;
  const total = d.fin.getTime() - d.inicio.getTime();
  const quedan = Math.max(0, d.fin.getTime() - d.ahora.getTime());
  if (total <= 0) return 0;
  return Math.min(d.pagadoCentimos, Math.round((d.pagadoCentimos * quedan) / total));
}

// Fin del acceso del completo: N meses (6 por defecto) desde el primer pago, o desde el fin actual si renueva antes de acabar
export function sumarMeses(desde: Date, meses: number): Date {
  const f = new Date(desde);
  const dia = f.getUTCDate();
  f.setUTCMonth(f.getUTCMonth() + meses);
  if (f.getUTCDate() < dia) f.setUTCDate(0); // 31 ago + 6 meses = 28/29 feb, no 3 mar
  return f;
}

export function finCompleto(d: { accesoActual: Date | null; ahora: Date; meses: number }): Date {
  const base = d.accesoActual && d.accesoActual > d.ahora ? d.accesoActual : d.ahora;
  return sumarMeses(base, d.meses);
}

// Hasta cuándo sigue el acceso si el alumno canceló su suscripción (null si no la ha cancelado). El portal de Stripe
// cancela con cancel_at (una fecha) y la API con cancel_at_period_end. Los plazos llevan cancel_at por su schedule
// (se cortan solos tras la última cuota): eso no es una cancelación.
export function finPorCancelacion(sub: { cancel_at: number | null; cancel_at_period_end: boolean; schedule: unknown }, finPeriodo: string | null): string | null {
  if (sub.schedule) return null;
  if (sub.cancel_at) return new Date(sub.cancel_at * 1000).toISOString();
  return sub.cancel_at_period_end ? finPeriodo : null;
}

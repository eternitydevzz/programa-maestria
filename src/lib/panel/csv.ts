// CSV para Excel (plan §8.9): UTF-8 con BOM para que lea las tildes y «;» de separador, el de Excel en español
// (Cristian, 31 oct). Sin dependencias de servidor: se prueba con Vitest.
export type Celda = string | number | boolean | null | undefined;

// Una celda que empieza por = + - @ Excel la ejecuta como fórmula (inyección en CSV): se le pone delante un apóstrofo
export function celda(v: Celda, sep: string): string {
  if (v === null || v === undefined) return "";
  let t = typeof v === "boolean" ? (v ? "sí" : "no") : String(v);
  if (/^[=+\-@\t\r]/.test(t) && typeof v !== "number") t = `'${t}`;
  return t.includes(sep) || /["\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function aCsv(cabecera: string[], filas: Celda[][], sep = ";"): string {
  const lineas = [cabecera, ...filas].map((f) => f.map((v) => celda(v, sep)).join(sep));
  return "﻿" + lineas.join("\r\n") + "\r\n";
}

// Fechas legibles en Excel: 2026-10-31 14:05 (hora de Nueva York, la del negocio)
export function fechaCsv(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(d).reduce<Record<string, string>>((a, x) => ((a[x.type] = x.value), a), {});
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

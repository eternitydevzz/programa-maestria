// Confeti al aprobar un examen o test (mejora 4, 1 dic): solo con «¡Aprobado!» (8/10 o más, lo decide el servidor).
// Solo CSS, sin dependencias. Decorativo (aria-hidden) y fuera con «reducir movimiento» (classroom.css).
import type { CSSProperties } from "react";

export const PIEZAS_CONFETI = 36;
const COLORES = ["var(--blue)", "var(--sky)", "#ffffff", "#1aa486", "#f5b301"];

// Siempre las mismas posiciones (sin Math.random): igual en el servidor y en el navegador
const PIEZAS = Array.from({ length: PIEZAS_CONFETI }, (_, i) => ({
  "--x": `${(i * 37) % 100}%`,
  "--d": `${((i * 53) % 900) / 1000}s`,
  "--g": `${(i % 2 ? 1 : -1) * (90 + ((i * 29) % 270))}deg`,
  background: COLORES[i % COLORES.length],
}) as CSSProperties);

export function ConfetiSiAprueba({ aprobado }: { aprobado: boolean }) {
  if (!aprobado) return null;
  return (
    <div className="confeti" aria-hidden="true">
      {PIEZAS.map((estilo, i) => <i key={i} style={estilo} />)}
    </div>
  );
}

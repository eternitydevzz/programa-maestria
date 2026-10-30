// Filtro con contador (§4.5), como los de la Biblioteca: «Todos 21 · Fase 0 2 …». Uno elegido a la vez.
import type { ReactNode } from "react";

export function Chip({ activo, contador, onClick, children }: { activo: boolean; contador?: number; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip" aria-pressed={activo} onClick={onClick}>
      {children}
      {contador !== undefined && <span>{contador}</span>}
    </button>
  );
}

export function Chips({ children, etiqueta }: { children: ReactNode; etiqueta?: string }) {
  return (
    <div className="chips" role="group" aria-label={etiqueta}>
      {children}
    </div>
  );
}

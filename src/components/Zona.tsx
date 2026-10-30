// Contenedor de sección para los prefijos de CSS (Fase 3): todo el CSS se carga en todas las páginas, así que cada
// hoja de página envuelve sus reglas con su .z-… y no se cuelan en otras. display: contents (base.css): no cambia el diseño.
import type { ReactNode } from "react";

export function Zona({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className={`z-${nombre}`} data-envoltura="1">
      {children}
    </div>
  );
}

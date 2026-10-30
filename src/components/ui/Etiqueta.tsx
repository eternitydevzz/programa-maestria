// Etiqueta pequeña sobre portadas y tarjetas (.tipo): «Nuevo», «Próximamente», «Clase destacada», «Guía»…
import type { ReactNode } from "react";

export function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={`tipo${className ? ` ${className}` : ""}`}>{children}</span>;
}

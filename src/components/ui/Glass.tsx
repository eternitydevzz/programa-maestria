// Tarjeta de cristal (§4.3): degradado 160deg, desenfoque y borde --line. Las clases de estilo están en base.css.
import type { HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLElement> & { como?: "div" | "section" | "article" | "aside"; children: ReactNode };

export function Glass({ como: Etiqueta = "div", className, children, ...resto }: Props) {
  return (
    <Etiqueta className={`glass${className ? ` ${className}` : ""}`} {...resto}>
      {children}
    </Etiqueta>
  );
}

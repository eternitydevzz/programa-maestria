// Botón de la marca (§4.5): principal (azul), secundario (cristal) o blanco (sobre fondo oscuro, como la CTA).
// Con href es un enlace; sin href, un botón.
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Variante = "principal" | "secundario" | "blanco";
const CLASE: Record<Variante, string> = { principal: "btn", secundario: "btn-sec", blanco: "btn-blanco" };

type Props = { variante?: Variante; href?: string; className?: string; children: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function Boton({ variante = "principal", href, className, children, type = "button", ...resto }: Props) {
  const clase = `${CLASE[variante]}${className ? ` ${className}` : ""}`;
  if (href) {
    return (
      <Link href={href} className={clase}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={clase} {...resto}>
      {children}
    </button>
  );
}

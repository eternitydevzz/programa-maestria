import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: comunidad.css (el calendario comparte hoja con Comunidad)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="calendario">{children}</Zona>;
}

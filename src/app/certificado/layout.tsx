import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: niveles.css (.z-certificado, página pública de verificación)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="certificado">{children}</Zona>;
}

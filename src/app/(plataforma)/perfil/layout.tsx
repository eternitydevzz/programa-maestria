import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: panel-b.css (.z-perfil: avisos por email y Mis datos) y niveles.css (Fase 8)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="perfil">{children}</Zona>;
}

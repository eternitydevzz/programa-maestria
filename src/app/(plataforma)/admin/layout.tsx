import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: panel.css (tablas del panel)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="panel">{children}</Zona>;
}

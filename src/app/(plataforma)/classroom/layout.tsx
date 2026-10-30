import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: classroom.css (lista de módulos, módulo y clase)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="classroom">{children}</Zona>;
}

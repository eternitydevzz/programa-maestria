import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: tareas.css
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="tareas">{children}</Zona>;
}

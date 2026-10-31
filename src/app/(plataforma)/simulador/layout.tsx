import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: simulador.css (.z-simulador)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="simulador">{children}</Zona>;
}

import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: biblioteca.css
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="biblioteca">{children}</Zona>;
}

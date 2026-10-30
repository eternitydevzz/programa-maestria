import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: clase.css (página de la clase)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="clase">{children}</Zona>;
}

import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la sección: planes.css
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="planes">{children}</Zona>;
}

import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Prefijo de CSS de la oleada 4: oleada4.css
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="o4">{children}</Zona>;
}

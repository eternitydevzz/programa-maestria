import type { ReactNode } from "react";
import { Zona } from "@/components/Zona";

// Misma página pública que /planes (planes.css: .publica, la bandera y la tarjeta .pausado)
export default function Layout({ children }: { children: ReactNode }) {
  return <Zona nombre="planes">{children}</Zona>;
}

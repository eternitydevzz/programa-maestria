import type { Metadata } from "next";
import { PaginaLegal } from "@/components/legal/PaginaLegal";
import { Zona } from "@/components/Zona";
import { PRIVACIDAD } from "@/lib/legal/textos";

export const metadata: Metadata = { title: "Privacidad" };

// Provisional de Claude hasta que el abogado dé el definitivo (Cristian, 1 nov). Incluye las cookies (#cookies)
export default function Privacidad() {
  return <Zona nombre="legal"><PaginaLegal texto={PRIVACIDAD} /></Zona>;
}

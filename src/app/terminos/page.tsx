import type { Metadata } from "next";
import { PaginaLegal } from "@/components/legal/PaginaLegal";
import { Zona } from "@/components/Zona";
import { TERMINOS } from "@/lib/legal/textos";

export const metadata: Metadata = { title: "Términos" };

// Provisional de Claude hasta que el abogado dé el definitivo (Cristian, 1 nov). Incluye el desistimiento (#desistimiento)
export default function Terminos() {
  return <Zona nombre="legal"><PaginaLegal texto={TERMINOS} /></Zona>;
}

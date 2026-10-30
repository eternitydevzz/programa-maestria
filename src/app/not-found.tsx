import type { Metadata } from "next";
import Link from "next/link";
import { CajaAcceso } from "@/components/acceso/Caja";

export const metadata: Metadata = { title: "Página no encontrada" };

// 404 propio, en español y con la marca (también lo usan los notFound() de la plataforma)
export default function NoEncontrada() {
  return (
    <CajaAcceso titulo="Esta página no existe" texto="Puede que el enlace esté mal escrito o que la página se haya movido.">
      <Link href="/inicio" className="btn">
        Ir a Inicio
      </Link>
    </CajaAcceso>
  );
}

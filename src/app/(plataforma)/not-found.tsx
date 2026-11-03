import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Página no encontrada" };

// «No existe» dentro de la plataforma, con el menú (Cristian, 3 nov): lo usan los notFound() de las páginas (una clase o
// una sección ocultas). La caja pública de src/app/not-found.tsx queda para las direcciones que no son de la plataforma.
export default function NoEncontradaPlataforma() {
  return (
    <section className="clase-cerrada glass aparece">
      <span className="cand-gr"><Icon nombre="buscar" /></span>
      <h2>Esta página no existe</h2>
      <p>Puede que el enlace esté mal escrito o que este contenido ya no esté disponible.</p>
      <Link href="/inicio" className="btn">Ir a Inicio</Link>
    </section>
  );
}

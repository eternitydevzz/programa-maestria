import type { Metadata } from "next";
import { Suspense } from "react";
import { Biblioteca } from "@/components/recursos/Biblioteca";
import { exigirSesion } from "@/lib/dal";
import { leerBiblioteca, urlPortada } from "@/lib/recursos/datos";

export const metadata: Metadata = { title: "Biblioteca" };

// La Biblioteca dentro de Programa (Fase 6 · A3b, plan §7.20, maqueta biblioteca.html): la ven entera los dos planes.
// El layout de la plataforma ya corta a quien está pausado o vencido.
async function Contenido() {
  await exigirSesion("/biblioteca");
  const recursos = await leerBiblioteca();
  return <Biblioteca recursos={recursos.map((r) => ({ ...r, portada: urlPortada(r.portada) }))} />;
}

export default function PaginaBiblioteca() {
  return (
    <Suspense fallback={<p className="cargando">Abriendo la Biblioteca…</p>}>
      <Contenido />
    </Suspense>
  );
}

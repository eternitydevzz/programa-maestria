import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelContenido } from "@/components/panel/contenido/PanelContenido";
import { exigirRol } from "@/lib/dal";
import { leerArbol } from "@/lib/datos/contenido";

export const metadata: Metadata = { title: "Contenido" };

// Editor y admin (exigirRol en la primera línea). Lee con la sesión: RLS deja al equipo ver todo, también lo oculto.
async function Contenido() {
  await exigirRol("editor", "admin");
  return <PanelContenido inicial={await leerArbol()} />;
}

export default function PaginaContenido() {
  return (
    <Suspense fallback={<p className="cargando">Cargando el contenido…</p>}>
      <Contenido />
    </Suspense>
  );
}

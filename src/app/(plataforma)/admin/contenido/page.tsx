import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelContenido } from "@/components/panel/contenido/PanelContenido";
import { exigirRol } from "@/lib/dal";
import { leerArbol } from "@/lib/datos/contenido";

export const metadata: Metadata = { title: "Contenido" };

// «Generar con IA» es una Server Action de esta página y toma este límite (doc. de Next: maxDuration → Server Actions).
// Con el simulador tarda nada; la llamada real a Claude (hasta 16.000 tokens de salida) se mide en la Fase C.
export const maxDuration = 120;

// Editor y admin (exigirRol en la primera línea). Lee con la sesión: RLS deja al equipo ver todo, también lo oculto.
// ?modulo=<id>: el «Editar» del engranaje del Classroom abre el panel con ese módulo elegido (entrega 4)
type Busqueda = Promise<{ modulo?: string | string[] }>;

async function Contenido({ searchParams }: { searchParams: Busqueda }) {
  await exigirRol("editor", "admin");
  const { modulo } = await searchParams;
  return <PanelContenido inicial={await leerArbol()} moduloInicial={typeof modulo === "string" ? modulo : null} />;
}

export default function PaginaContenido({ searchParams }: { searchParams: Busqueda }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando el contenido…</p>}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

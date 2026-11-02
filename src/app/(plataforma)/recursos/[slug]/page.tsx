import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FichaRecurso } from "@/components/recursos/FichaRecurso";
import { exigirSesion } from "@/lib/dal";
import { leerBiblioteca, leerRecurso, urlPortada } from "@/lib/recursos/datos";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const r = /^[a-z0-9-]{1,90}$/.test(slug) ? await leerRecurso(slug) : null;
  return { title: r?.titulo ?? "Biblioteca" };
}

// Ficha de un recurso de la Biblioteca (Fase 6 · A3b). La ven los dos planes con acceso (el layout corta al resto).
async function Contenido({ params }: { params: Params }) {
  const { slug } = await params;
  const yo = await exigirSesion(`/recursos/${slug}`);
  if ((await accesoSeccion(yo, "biblioteca")) === "candado") return <SoloCompleto {...CANDADOS.biblioteca} />;
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) notFound();
  const r = await leerRecurso(slug);
  if (!r) notFound();
  // Para los pasos de una ruta: el título de cada guía
  const titulos = r.tipo === "Ruta" ? new Map((await leerBiblioteca()).map((x) => [x.slug, x.titulo])) : new Map<string, string>();
  return <FichaRecurso r={r} titulos={titulos} portada={urlPortada(typeof r.datos.portada === "string" ? r.datos.portada : null)} />;
}

export default function PaginaRecurso({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}

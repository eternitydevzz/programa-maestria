import type { Metadata } from "next";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FichaRecurso } from "@/components/recursos/FichaRecurso";
import { GuiaOriginal, type GuiaDatos, type Relacionada } from "@/components/recursos/GuiaOriginal";
import { logosDe, siguienteDeRuta, type RutaGuia, type Seccion } from "@/lib/recursos/guia";
import type { Recurso, RecursoTarjeta } from "@/lib/recursos/datos";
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
  // Guías rápidas y posts: la ficha de la original (guia.html; Cristian, 3 nov). Y los manuales de Maestria Pro (misma forma)
  if (r.tipo === "Guía rápida" || r.tipo === "Post" || r.tipo === "Maestria Pro") return <Guia r={r} biblioteca={await leerBiblioteca()} />;
  // Para los pasos de una ruta: el título de cada guía
  const titulos = r.tipo === "Ruta" ? new Map((await leerBiblioteca()).map((x) => [x.slug, x.titulo])) : new Map<string, string>();
  return <FichaRecurso r={r} titulos={titulos} portada={urlPortada(typeof r.datos.portada === "string" ? r.datos.portada : null)} />;
}

const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
// Lo que cuenta logosDe() de la original: la guía entera (título, tema y todo su contenido)
const paraLogos = (r: Recurso) => ({ t: r.titulo, tema: r.tema, ...r.datos });

async function Guia({ r, biblioteca }: { r: Recurso; biblioteca: RecursoTarjeta[] }) {
  const d = r.datos;
  const g: GuiaDatos = {
    slug: r.slug, titulo: r.titulo, tema: r.tema, d: texto(d.d), min: typeof d.min === "number" ? d.min : null,
    post: texto(d.post), esPost: r.tipo === "Post",
    secciones: lista<Seccion>(d.secciones).filter((s) => s && typeof s.h === "string"),
    faq: lista<{ q: string; a: string }>(d.faq), ficha: d.ficha ? lista<[string, string]>(d.ficha) : null,
    fichaNombre: texto(d.fichaNombre), usos: d.usos ? lista<NonNullable<GuiaDatos["usos"]>[number]>(d.usos) : null,
  };
  // Las guías web de la original (GUIAS_WEB), en su orden: las del mismo tema primero (3 en «Sigue leyendo»)
  const web = biblioteca.filter((x) => x.tipo === "Guía rápida" || x.tipo === "Post");
  const rutas: RutaGuia[] = biblioteca.filter((x) => x.tipo === "Ruta").map((x) => ({ titulo: x.titulo, color: x.color, pasos: x.pasos ?? [] }));
  const siguiente = siguienteDeRuta(r.slug, rutas, new Map(web.map((x) => [x.slug, { titulo: x.titulo, d: x.d }])));
  let rel = web.filter((x) => x.slug !== r.slug && x.tema === r.tema).slice(0, 3);
  if (rel.length < 3) rel = [...rel, ...web.filter((x) => x.slug !== r.slug && !rel.includes(x)).slice(0, 3 - rel.length)];
  const relacionadas: Relacionada[] = await Promise.all(rel.map(async (x) => {
    const completo = await leerRecurso(x.slug);
    return { slug: x.slug, titulo: x.titulo, tema: x.tema, min: x.min, logo: completo ? logosDe(paraLogos(completo))[0] ?? null : null };
  }));
  return <GuiaOriginal g={g} logos={logosDe(paraLogos(r))} siguiente={siguiente} relacionadas={relacionadas} />;
}

export default function PaginaRecurso({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Abriendo…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}

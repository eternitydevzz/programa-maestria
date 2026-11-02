import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { GuiaVisual } from "@/components/sistemas/GuiaVisual";
import { GuiaHtml, Repo } from "@/components/sistemas/Repo";
import { CANDADOS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { accesoSeccion } from "@/lib/datos/secciones";
import { exigirSesion } from "@/lib/dal";
import { leerGuia, leerGuiaComun, leerSistemas } from "@/lib/datos";

type Params = Promise<{ slug: string }>;

export const metadata: Metadata = { title: "Sistemas" };

async function Guia({ params }: { params: Params }) {
  const { slug } = await params;
  if ((await accesoSeccion(await exigirSesion(`/sistemas/${slug}`), "sistemas")) === "candado") return <SoloCompleto {...CANDADOS.sistemas} />;
  const [{ sistemas }, guia, comun] = await Promise.all([leerSistemas(), leerGuia(slug), leerGuiaComun()]);
  const s = sistemas.find((x) => x.slug === slug);
  if (!s) notFound();
  // Con guía visual el índice sale de sus partes y pasos; sin ella, del índice de la guía antigua
  const indice = guia
    ? [
        { id: "en-corto", label: "En corto" },
        { id: "necesitas", label: "Lo que necesitas" },
        { id: "preparacion", label: "1 · Prepara tu computadora" },
        { id: "instalacion", label: `2 · Instala ${s.nombre}` },
        ...guia.pasos.map((p, n) => ({ id: `paso-${p.id}`, label: `${n + 1}. ${p.h}` })),
        { id: "si-falla", label: "3 · Si algo falla" },
        { id: "reglas", label: "4 · Reglas de oro" },
      ]
    : s.indice;
  const totalPasos = guia?.pasos.length ?? 0;

  return (
    <div>
      {/* Cabecera copiada de maquetas/sistema.html (.cabeza): etiquetas, nombre, para qué sirve */}
      <Link href="/sistemas" className="volver-sis">← Volver a Sistemas</Link>
      <section className="cabeza glass">
        <div className="etiquetas">
          <span className={`tipo${s.nivel === "Avanzado" ? " naranja" : ""}`}>{s.nivel}</span>
          <span className="tipo gris">{s.plataforma}</span>
          <span className="tipo gris"><Icon nombre="reloj" /> {s.tiempo}</span>
          {totalPasos > 0 && <span className="tipo gris">{totalPasos} prompts</span>}
        </div>
        <h1>{s.nombre}</h1>
        <p>{s.descripcion}</p>
        <div className="stack">{s.stack.map((t) => <span key={t}>{t}</span>)}</div>
      </section>

      <Repo url={s.repo} nombre={s.nombre} slug={s.slug} />

      <div className="guia-grid">
        <nav className="indice glass" aria-label="Índice de la guía">
          <span className="mono">En esta guía</span>
          {indice.map((t) => (
            <a key={t.id} href={`#${t.id}`}>
              {t.label}
            </a>
          ))}
        </nav>
        {guia ? <GuiaVisual slug={s.slug} nombre={s.nombre} repo={s.repo} guia={guia} comun={comun} /> : <GuiaHtml html={s.html} />}
      </div>
    </div>
  );
}

export default function PaginaSistema({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="cargando">Cargando guía…</p>}>
      <Guia params={params} />
    </Suspense>
  );
}

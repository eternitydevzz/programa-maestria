import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { GuiaVisual } from "@/components/sistemas/GuiaVisual";
import { GuiaHtml, Repo } from "@/components/sistemas/Repo";
import { CANDADO_SISTEMAS, SoloCompleto } from "@/components/planes/SoloCompleto";
import { esClub, exigirSesion } from "@/lib/dal";
import { leerGuia, leerGuiaComun, leerSistemas } from "@/lib/datos";
import { colorSistema } from "@/lib/tipos";

type Params = Promise<{ slug: string }>;

export const metadata: Metadata = { title: "Sistemas" };

async function Guia({ params }: { params: Params }) {
  const { slug } = await params;
  if (esClub(await exigirSesion(`/sistemas/${slug}`))) return <SoloCompleto {...CANDADO_SISTEMAS} />;
  const [{ sistemas }, guia, comun] = await Promise.all([leerSistemas(), leerGuia(slug), leerGuiaComun()]);
  const i = sistemas.findIndex((s) => s.slug === slug);
  if (i < 0) notFound();
  const s = sistemas[i];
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
    <div style={{ "--c": colorSistema(i) } as CSSProperties}>
      <section className={`guia-cab aparece${s.portada ? " con-portada" : ""}`}>
        {s.portada && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="guia-portada" src={s.portada} alt="" />
        )}
        <Link href="/sistemas" className="volver">
          <Icon nombre="izquierda" /> Todos los sistemas
        </Link>
        <span className="mono">Sistema · {s.plataforma}</span>
        <h2>{s.nombre}</h2>
        <p>{s.descripcion}</p>
        <div className="guia-datos">
          <span>
            <Icon nombre="trofeo" /> Nivel {s.nivel.toLowerCase()}
          </span>
          <span>
            <Icon nombre="reloj" /> {s.tiempo} de instalación
          </span>
          {totalPasos > 0 && (
            <span>
              <Icon nombre="maestro" /> {totalPasos} prompts para copiar y pegar
            </span>
          )}
          <span>
            <Icon nombre="capas" /> {s.stack.join(" · ")}
          </span>
        </div>
      </section>

      <Repo url={s.repo} nombre={s.nombre} />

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

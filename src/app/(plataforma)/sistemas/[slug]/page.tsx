import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { GuiaHtml, Repo } from "@/components/sistemas/Repo";
import { leerSistemas } from "@/lib/datos";
import { colorSistema } from "@/lib/tipos";

type Params = Promise<{ slug: string }>;

export const metadata: Metadata = { title: "Sistemas" };

async function Guia({ params }: { params: Params }) {
  const { slug } = await params;
  const { sistemas } = await leerSistemas();
  const i = sistemas.findIndex((s) => s.slug === slug);
  if (i < 0) notFound();
  const s = sistemas[i];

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
          <span>
            <Icon nombre="capas" /> {s.stack.join(" · ")}
          </span>
        </div>
      </section>

      <Repo url={s.repo} nombre={s.nombre} />

      <div className="guia-grid">
        <nav className="indice glass" aria-label="Índice de la guía">
          <span className="mono">En esta guía</span>
          {s.indice.map((t) => (
            <a key={t.id} href={`#${t.id}`}>
              {t.label}
            </a>
          ))}
        </nav>
        <GuiaHtml html={s.html} />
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

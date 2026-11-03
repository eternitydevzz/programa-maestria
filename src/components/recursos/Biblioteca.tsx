"use client";
// Índice de la Biblioteca (Fase 6 · A3b, maquetas/biblioteca.html): buscador de toda la Biblioteca, chips con la
// cifra de cada sección y las 10 secciones en orden, cada una con sus primeras tarjetas y «Ver todos (N)».
// Como biblioteca.codigomaestria.com, cada sección tiene su vista (?seccion=rutas…): solo ella, con todas sus tarjetas
// (Cristian, 3 nov: «la original tiene una pestaña para cada una»). Sin sección, la portada con un poco de cada una.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { BotonCopiar } from "@/components/ui/BloquePrompt";
import { coincide } from "@/components/ui/BuscadorSeccion";
import { ListaRecogida } from "@/components/ui/ListaRecogida";
import type { TipoRecurso } from "@/lib/recursos/biblioteca";
import type { RecursoTarjeta } from "@/lib/recursos/datos";

// Las 10 secciones de la maqueta (§7.20), con el tipo de recurso que va en cada una
export const SECCIONES: { id: string; tipo: TipoRecurso; chip: string; etq: string; h2: string; n: number; cols: "tres" | "cuatro" }[] = [
  { id: "rutas", tipo: "Ruta", chip: "Rutas", etq: "Rutas de aprendizaje", h2: "Sigue un camino, de fácil a difícil", n: 6, cols: "tres" },
  { id: "clases", tipo: "Clase", chip: "Clases en vídeo", etq: "Clases en vídeo", h2: "Empieza por aquí", n: 4, cols: "cuatro" },
  { id: "guias", tipo: "Guía", chip: "Guías PDF", etq: "Guías PDF", h2: "Guías paso a paso", n: 4, cols: "cuatro" },
  { id: "rapidas", tipo: "Guía rápida", chip: "Guías rápidas", etq: "Guías rápidas", h2: "Lo justo para entenderlo", n: 4, cols: "cuatro" },
  { id: "prompts", tipo: "Prompts", chip: "Prompts", etq: "Prompts", h2: "Prompts listos para copiar", n: 3, cols: "tres" },
  { id: "skills", tipo: "Skill", chip: "Skills y plugins", etq: "Skills y plugins", h2: "Dale superpoderes a Claude", n: 3, cols: "tres" },
  { id: "mcp", tipo: "MCP", chip: "MCP", etq: "MCP", h2: "Conecta Claude con tus herramientas", n: 3, cols: "tres" },
  { id: "herramientas", tipo: "Herramienta", chip: "Herramientas", etq: "Herramientas", h2: "Lo que uso cada semana", n: 3, cols: "tres" },
  { id: "posts", tipo: "Post", chip: "De mis posts", etq: "De mis posts", h2: "Lo que publico, explicado entero", n: 3, cols: "tres" },
  { id: "repos", tipo: "Repo", chip: "Mapa de repos", etq: "Mapa de repos", h2: "Herramientas open source para instalar y vender", n: 0, cols: "tres" },
];

// Colores de las rutas (los «usos» de la marca, §4.1, en rgb)
const COLOR: Record<string, string> = { azul: "77, 163, 255", morado: "164, 107, 255", verde: "32, 201, 151", naranja: "255, 154, 60", rosa: "255, 95, 162" };

function Ruta({ r, titulos }: { r: RecursoTarjeta; titulos: Map<string, string> }) {
  const [abierta, setAbierta] = useState(false);
  const pasos = r.pasos ?? [];
  return (
    <div className="ruta-caja">
      <button type="button" className="ruta-b glass tarjeta" style={{ "--c": COLOR[r.color ?? "azul"] ?? COLOR.azul } as React.CSSProperties} aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
        <span className="ic" aria-hidden="true" />
        <div><h3>{r.titulo}</h3><span>{pasos.length} pasos</span></div>
        <span className="fl" aria-hidden="true">{abierta ? "▴" : "▾"}</span>
      </button>
      {abierta && (
        <ol className="ruta-pasos glass">
          {pasos.map((p) => <li key={p}><Link href={`/recursos/${p}`}>{titulos.get(p) ?? p}</Link></li>)}
        </ol>
      )}
    </div>
  );
}

function Pack({ r }: { r: RecursoTarjeta }) {
  const [abierto, setAbierto] = useState(false);
  const prompts = r.prompts ?? [];
  return (
    <div className="pack-caja">
      <button type="button" className="pack glass" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <b>{r.titulo}</b><span>{abierto ? "Ocultar ▴" : `Ver los ${prompts.length} prompts ▾`}</span>
      </button>
      {abierto && (
        <div className="pack-prompts">
          {r.d && <p className="pack-d">{r.d}</p>}
          {prompts.map((p, i) => (
            <div key={i} className="pack-prompt glass">
              <div className="pack-cab"><b>{p.t}</b><BotonCopiar texto={p.c} /></div>
              <p>{p.c}</p>
            </div>
          ))}
          <Link className="ver-ficha" href={`/recursos/${r.slug}`}>Abrir el pack →</Link>
        </div>
      )}
    </div>
  );
}

const Tarjeta = ({ r }: { r: RecursoTarjeta }) => (
  <Link className="rec glass tarjeta" href={`/recursos/${r.slug}`}>
    {r.portada && (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="rec-portada" src={r.portada} alt="" loading="lazy" width={640} height={360} />
    )}
    {r.tema && <span className="mono">{r.tema}</span>}
    <h3>{r.titulo}</h3>
    {r.d && <p>{r.d}</p>}
  </Link>
);

const Video = ({ r }: { r: RecursoTarjeta }) => (
  <a className="vid glass tarjeta" href={`/recursos/${r.slug}`}>
    <div className="img">
      {r.img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={r.img} alt="" loading="lazy" width={480} height={360} />
      )}
      <span className="play" aria-hidden="true"><Icon nombre="play" /></span>
    </div>
    <h3>{r.titulo}</h3>
  </a>
);

export function Biblioteca({ recursos }: { recursos: RecursoTarjeta[] }) {
  const [busca, setBusca] = useState("");
  const buscando = busca.trim().length > 0;
  const titulos = new Map(recursos.map((r) => [r.slug, r.titulo]));
  const de = (tipo: TipoRecurso) => recursos.filter((r) => r.tipo === tipo && coincide(`${r.titulo} ${r.d ?? ""} ${r.tema ?? ""}`, busca));
  const total = recursos.filter((r) => SECCIONES.some((s) => s.tipo === r.tipo)).length;
  const seccion = useSearchParams().get("seccion");
  const elegida = SECCIONES.find((s) => s.id === seccion) ?? null;
  const ruta = usePathname();
  // Buscando: en toda la Biblioteca. Con una sección elegida: solo ella y entera
  const sola = elegida && !buscando;
  const vistas = SECCIONES.filter((s) => !sola || s.id === elegida.id).map((s) => ({ ...s, items: de(s.tipo) }));

  return (
    <>
      <div className="tit centrado">
        <div>
          <span className="mono">Biblioteca · incluida en tu plan</span>
          <h1>Todo lo que uso para vender Sistemas IA en USA</h1>
          <p>Clases, guías, prompts, skills y MCP en un solo sitio.</p>
        </div>
      </div>
      <div className="buscador">
        <label className="buscar">
          <Icon nombre="buscar" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busca en toda la Biblioteca: guías, prompts, skills…" aria-label="Buscar en la Biblioteca" />
        </label>
        <div className="chips" role="group" aria-label="Secciones">
          <Link className="chip" aria-current={!elegida ? "page" : undefined} href={ruta}>Todo <span>{total}</span></Link>
          {SECCIONES.map((s) => (
            <Link key={s.id} className="chip" aria-current={elegida?.id === s.id ? "page" : undefined} href={`${ruta}?seccion=${s.id}`}>
              {s.chip} <span>{buscando ? de(s.tipo).length : recursos.filter((r) => r.tipo === s.tipo).length}</span>
            </Link>
          ))}
        </div>
        {buscando && !vistas.some((s) => s.items.length) && <p className="sin-resultados">No hay nada con «{busca}». Prueba con otra palabra.</p>}
      </div>

      {vistas.filter((s) => s.items.length).map((s, i) => (
        <section key={s.id} className="sec-b" id={s.id}>
          <div className="tit"><div><span className="mono">{sola ? `${s.items.length} · ${s.etq}` : `${String(i + 1).padStart(2, "0")} · ${s.etq}`}</span><h2>{s.h2}</h2></div></div>
          {s.tipo === "Ruta" && <div className="tres">{s.items.map((r) => <Ruta key={r.slug} r={r} titulos={titulos} />)}</div>}
          {s.tipo === "Clase" && <div className="cuatro vids">{s.items.map((r) => <Video key={r.slug} r={r} />)}</div>}
          {s.tipo === "Prompts" && (
            <ListaRecogida n={s.n} buscando={buscando || !!sola} className="lista-pack">{s.items.map((r) => <Pack key={r.slug} r={r} />)}</ListaRecogida>
          )}
          {s.tipo === "Repo" && (
            <>
              <div className="mapa glass">
                <span className="num">{s.items.length}</span>
                <div><h3>Mapa de oportunidades: {s.items.length} repos para instalar y vender</h3><p>Herramientas open source evaluadas por facilidad de instalación y de venta, con precios de setup y mensualidad.</p></div>
              </div>
              <ListaRecogida n={s.n} buscando={buscando || !!sola} etiqueta="los repos" className="tres">{s.items.map((r) => <Tarjeta key={r.slug} r={r} />)}</ListaRecogida>
            </>
          )}
          {!["Ruta", "Clase", "Prompts", "Repo"].includes(s.tipo) && (
            <ListaRecogida n={s.n} buscando={buscando || !!sola} className={s.cols}>{s.items.map((r) => <Tarjeta key={r.slug} r={r} />)}</ListaRecogida>
          )}
        </section>
      ))}
    </>
  );
}

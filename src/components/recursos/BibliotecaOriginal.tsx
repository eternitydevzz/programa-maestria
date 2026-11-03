"use client";
// La Biblioteca dentro de academy, copia exacta de la original (Biblioteca de recursos/recursos.html; Cristian, 3 nov:
// «Copia exacta de la original»). Mismo marcado y mismas clases que la original, con su CSS encerrado en .bib-o
// (styles/biblioteca-original.css, generado por scripts/copiar-css-biblioteca.mjs). Una vista por sección (?seccion=…),
// como su menú: Inicio (bento, clases, ruta recomendada y últimos posts) o una sección sola con su filtro por tema, su
// buscador y «Ver todos». Los datos son los de Supabase (los mismos que la original, copiados por la GitHub Action).
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { RecursoTarjeta } from "@/lib/recursos/datos";

const REDES = { ig: "https://www.instagram.com/cristianews.ai/", yt: "https://www.youtube.com/@CristianNewsAI" };
// «Ruta recomendada» de Inicio: las 3 guías de rutas.js (EMPIEZA)
// Orden de los temas de Guías (CATEGORIAS de guias.js)
const CATEGORIAS_GUIAS = ["Conseguir clientes", "Oferta y precios", "Automatizaciones", "Contenido y marca", "Claude y herramientas", "AI para tu día a día"];
const EMPIEZA = ["que-es-un-asistente-de-ia", "configura-claude-en-10-minutos", "4-agentes-whatsapp-para-vender"];

const Svg = {
  play: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>,
  bajar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14" /></svg>,
  lupa: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  ig: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>,
  yt: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .6 12a31 31 0 0 0 .4 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-4.8 31 31 0 0 0-.4-4.8zM9.7 15.3V8.7l5.8 3.3z" /></svg>,
  ruta: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /></svg>,
};

const buscable = (r: RecursoTarjeta) => `${r.titulo} ${r.d ?? ""} ${r.tema ?? ""} ${r.para ?? ""} ${r.repo ?? ""}`.toLowerCase();

// El «Copiar» de la original (copiar() de comun.js): copia el prompt o el comando y avisa en el propio botón
function Prompt({ c }: { c: string }) {
  const [aviso, setAviso] = useState("");
  const copiar = () => navigator.clipboard?.writeText(c).then(() => setAviso("Copiado ✓"), () => setAviso("Selecciónalo y copia")).finally(() => setTimeout(() => setAviso(""), 1600));
  return <div className="prompt"><button type="button" onClick={copiar}>{aviso || "Copiar"}</button><code>{c}</code></div>;
}

// cuenta: false = no suma en las cifras del filtro (la tarjeta del mapa en Guías, como en la original)
type Item = { key: string; cat: string; buscar: string; nodo: (clase: string) => ReactNode; cuenta?: boolean };

// Una sección de la original: filtro por tema, buscador propio (buscadorSeccion), lista y «Ver todos» (recoger)
// orden: el de los temas (Guías usa CATEGORIAS de guias.js); sin él, por abecedario como Prompts y Guías rápidas
function Lista({ items, clase, recoge, etiqueta, buscar, filtro, todas = "Todas", orden }: {
  items: Item[]; clase: string; recoge?: number; etiqueta?: string; buscar?: string; filtro?: boolean; todas?: string; orden?: string[];
}) {
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [abierta, setAbierta] = useState(false);
  const contados = items.filter((i) => i.cuenta !== false);
  const pos = (t: string) => { const n = orden?.indexOf(t) ?? -1; return n < 0 ? 999 : n; };
  const temas = filtro ? Object.entries(contados.reduce<Record<string, number>>((t, i) => ({ ...t, [i.cat]: (t[i.cat] ?? 0) + 1 }), {}))
    .sort(([a], [b]) => (orden ? pos(a) - pos(b) : a < b ? -1 : a > b ? 1 : 0)) : [];   // como sort() de la original (por código de letra)
  const texto = q.trim().toLowerCase();
  const vistos = items.filter((i) => !texto || i.buscar.includes(texto)).length;
  return (
    <>
      {filtro && (
        <div className="filtro-cat">
          <button type="button" className="chip" aria-pressed={!cat} onClick={() => setCat("")}>{todas}<span>{contados.length}</span></button>
          {temas.map(([t, n]) => <button key={t} type="button" className="chip" aria-pressed={cat === t} onClick={() => setCat(t)}>{t}<span>{n}</span></button>)}
        </div>
      )}
      {buscar && <label className="buscar buscar-seccion">{Svg.lupa}<input type="search" placeholder={buscar} autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></label>}
      <div className={[clase, (abierta || cat) && "abierta", texto && "buscando-seccion"].filter(Boolean).join(" ")}>
        {items.map((i, n) => i.nodo([recoge && n >= recoge && "extra", cat && i.cat !== cat && "oculta-cat", texto && !i.buscar.includes(texto) && "no-coincide-seccion"].filter(Boolean).join(" ")))}
      </div>
      {buscar && <p className="sin-resultados-seccion" style={{ display: texto && !vistos ? "block" : "none" }}>No hay nada con esa palabra en esta sección.</p>}
      {recoge && items.length > recoge && (
        <button type="button" className="ver-todos chip" onClick={() => setAbierta((a) => !a)}>{abierta ? "Ver menos ↑" : `Ver ${etiqueta ?? "todos"} (${items.length}) ↓`}</button>
      )}
    </>
  );
}

const Tit = ({ mono, h2 }: { mono: string; h2: string }) => <div className="tit"><div><span className="mono">{mono}</span><h2>{h2}</h2></div></div>;

function Herr({ r, clase, tipo, meta }: { r: RecursoTarjeta; clase: string; tipo: string; meta: string }) {
  return (
    <article className={`herr glass ${clase}`.trim()}>
      <div className="herr-cab"><span className="tipo">{tipo}</span><span className="herr-meta">{meta}</span></div>
      <h3>{r.titulo}</h3><p>{r.d}</p>{r.para && <p className="para"><b>Para qué te sirve:</b> {r.para}</p>}
      {(r.cmds ?? []).map((c) => <div className="cmd" key={c.c}><small>{c.donde}</small><Prompt c={c.c} /></div>)}
      {r.url && <a className="bajar" href={r.url} target="_blank" rel="noopener">{r.repo ?? "Abrir"} en GitHub →</a>}
    </article>
  );
}

function Pack({ r, clase }: { r: RecursoTarjeta; clase: string }) {
  const lista = r.prompts ?? [];
  const [plegado, setPlegado] = useState(lista.length > 1);
  return (
    <article className={["herr glass", plegado && "plegado", clase].filter(Boolean).join(" ")}>
      <div className="herr-cab"><span className="tipo">Prompts · {r.tema}</span><span className="herr-meta">{lista.length} prompts</span></div>
      <h3>{r.titulo}</h3><p>{r.d}</p>{r.para && <p className="para"><b>Para qué te sirve:</b> {r.para}</p>}
      {lista.map((x) => <div className="cmd" key={x.t + x.c.slice(0, 20)}><small>{x.t}</small><Prompt c={x.c} /></div>)}
      {lista.length > 1 && <button type="button" className="mas-prompts" onClick={() => setPlegado((p) => !p)}>{plegado ? `Ver los ${lista.length} prompts ↓` : "Ocultar ↑"}</button>}
    </article>
  );
}

const GuiaLeer = ({ r, clase, tipo }: { r: RecursoTarjeta; clase: string; tipo: string }) => (
  <Link className={`herr glass ${clase}`.trim()} href={`/recursos/${r.slug}`}>
    <div className="herr-cab"><span className="tipo">{tipo}</span>{r.min && <span className="herr-meta">{r.min} min</span>}</div>
    <h3>{r.titulo}</h3><p>{r.d}</p><span className="bajar">Leer la guía →</span>
  </Link>
);

export function BibliotecaOriginal({ recursos, nombre }: { recursos: RecursoTarjeta[]; nombre: string }) {
  const seccion = useSearchParams().get("seccion") ?? "inicio";
  const de = (tipo: RecursoTarjeta["tipo"]) => recursos.filter((r) => r.tipo === tipo);
  const porSlug = new Map(recursos.map((r) => [r.slug, r]));
  const [clases, guias, rapidas, prompts, skills, mcp, herramientas, posts, rutas, repos] =
    (["Clase", "Guía", "Guía rápida", "Prompts", "Skill", "MCP", "Herramienta", "Post", "Ruta", "Repo"] as const).map(de);
  const total = clases.length + guias.length + rapidas.length + prompts.length + skills.length + mcp.length + herramientas.length + posts.length;
  const item = (r: RecursoTarjeta, nodo: Item["nodo"], cat = r.tema ?? ""): Item => ({ key: r.slug, cat, buscar: buscable(r), nodo });
  const herrs = (lista: RecursoTarjeta[]) => lista.map((r) => item(r, (c) => <Herr key={r.slug} r={r} clase={c} tipo={r.tema ?? r.tipo} meta={[r.estrellas && `★ ${r.estrellas}`, r.licencia].filter(Boolean).join(" · ")} />));

  const listaClases = (
    <div className="clases">
      {clases.map((c) => (
        <Link key={c.slug} className="clase glass" href={`/recursos/${c.slug}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="img"><img src={c.img ?? ""} alt="" /><span className="play">{Svg.play}</span></div><h3>{c.titulo}</h3>
        </Link>
      ))}
    </div>
  );
  const destacada = clases[3] ?? clases[0];

  const vistas: Record<string, ReactNode> = {
    inicio: (
      <>
        <section id="inicio">
          <div className="bento">
            <div className="b b-hero glass">
              <div>
                <span className="mono" style={{ color: "var(--glow)" }}>Biblioteca · incluida en tu plan</span>
                <h1 className="saludo">Bienvenido{nombre && ` ${nombre}`} a la Biblioteca de Maestria, dentro tendrás todo lo que uso para <em>Vender Sistemas IA en USA</em>.</h1>
                <p>Clases, guías, prompts, skills y MCP en un solo sitio.</p>
              </div>
              <Link className="btn" href="?seccion=clases" style={{ alignSelf: "flex-start" }}>Explorar la biblioteca ↓</Link>
            </div>
            {destacada && (
              <Link className="b b-video glass" href={`/recursos/${destacada.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={destacada.youtube ? `https://i.ytimg.com/vi/${destacada.youtube}/maxresdefault.jpg` : destacada.img ?? ""} alt="" />
                <span className="play">{Svg.play}</span><div className="txt"><span className="tipo">Clase destacada</span><h3>{destacada.titulo}</h3></div>
              </Link>
            )}
            <a className="b b-red glass" href={REDES.ig} target="_blank" rel="noopener">{Svg.ig}<div><strong>Instagram</strong><small>@cristianews.ai</small></div></a>
            <a className="b b-red glass" href={REDES.yt} target="_blank" rel="noopener">{Svg.yt}<div><strong>YouTube</strong><small>@CristianNewsAI</small></div></a>
            <div className="b b-num glass"><b>{total}</b><span>recursos</span></div>
            <div className="b b-num glass"><b>{clases.length}</b><span>clases en vídeo</span></div>
          </div>
        </section>
        <section id="clases"><Tit mono="01 · Clases en vídeo" h2="Empieza por aquí" />{listaClases}</section>
        <section id="ruta-recomendada">
          <Tit mono="02 · Paso a paso" h2="Ruta recomendada" />
          <p className="sub">Tres guías en orden. El resto de la biblioteca sigue disponible en el menú.</p>
          <div className="e-pasos">
            {EMPIEZA.map((s) => porSlug.get(s)).filter((g): g is RecursoTarjeta => !!g).map((g, i) => (
              <Link key={g.slug} className="e-paso glass" href={`/recursos/${g.slug}`}><b>{i + 1}</b><div><span className="mono">Paso {i + 1}{g.min ? ` · ${g.min} min` : ""}</span><h3>{g.titulo}</h3></div><span className="flecha">→</span></Link>
            ))}
          </div>
        </section>
        <section id="ultimos-posts">
          <Tit mono="03 · Instagram" h2="Últimos posts de Instagram" />
          <p className="sub">Lo que prometí en mis últimos posts, listo para usar.</p>
          <div className="herrs">{posts.slice(0, 4).map((g) => <GuiaLeer key={g.slug} r={g} clase="" tipo={`Palabra · ${g.tema ?? ""}`} />)}</div>
          <Link className="ver-todos chip" href="?seccion=posts">Ver todos los posts →</Link>
        </section>
      </>
    ),
    rutas: (
      <section id="rutas">
        <Tit mono="Rutas de aprendizaje" h2="Sigue un camino, de fácil a difícil" />
        <div className="rutas">
          {rutas.map((r) => {
            const pasos = (r.pasos ?? []).map((p) => porSlug.get(p)).filter((g): g is RecursoTarjeta => !!g);
            const min = pasos.reduce((t, g) => t + (g.min ?? 0), 0);
            return (
              <details key={r.slug} className={`ruta glass ruta-${r.color ?? "azul"}`}>
                <summary><i>{Svg.ruta}</i><div><h3>{r.titulo}</h3><p>{r.d}</p><span className="meta">{pasos.length} pasos · unos {min} min de lectura</span></div><span className="abrir">⌄</span></summary>
                <ol>{pasos.map((g, i) => <li key={g.slug}><Link href={`/recursos/${g.slug}`}><b>{i + 1}</b><span>{g.titulo}</span>{g.min && <small>{g.min} min</small>}</Link></li>)}</ol>
              </details>
            );
          })}
        </div>
      </section>
    ),
    clases: <section id="clases"><Tit mono="01 · Clases en vídeo" h2="Empieza por aquí" />{listaClases}</section>,
    guias: (
      <section id="guias">
        <Tit mono="02 · Guías" h2="Guías paso a paso" />
        <Lista clase="guias" filtro orden={CATEGORIAS_GUIAS} recoge={9} etiqueta="las guías" buscar="Busca en las guías…" items={[
          ...guias.slice(0, 2), null, ...guias.slice(2),
        ].map((g) => g ? item(g, (c) => (
          <article key={g.slug} className={`guia glass ${c}`.trim()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {g.portada && <img src={g.portada} alt="" loading="lazy" />}
            <div className="cuerpo"><span className="tipo">Guía · {g.tema}</span><span className="cat">{g.tema}</span><h3>{g.titulo}</h3><p>{g.d}</p>
              <div className="pie"><a className="bajar" href={`/api/recursos/${g.slug}`}>{Svg.bajar}Descargar PDF</a>{g.pags && <span className="paginas">{g.pags} págs.</span>}</div></div>
          </article>
        )) : { key: "mapa", cat: "Oferta y precios", buscar: "mapa repos github oportunidades", cuenta: false, nodo: (c: string) => (
          <article key="mapa" className={`guia glass ${c}`.trim()}>
            <div className="miniatura"><b>{repos.length}</b><span>repos</span></div>
            <div className="cuerpo"><span className="tipo">Mapa · Oferta y precios</span><span className="cat">Oferta y precios</span><h3>Mapa de oportunidades: {repos.length} repos para instalar y vender</h3>
              <p>Herramientas open source evaluadas por facilidad de instalación y de venta, con precios de setup y mensualidad.</p>
              <div className="pie"><Link className="bajar" href="?seccion=repos">Abrir el mapa →</Link></div></div>
          </article>
        ) })} />
      </section>
    ),
    rapidas: (
      <section id="guias-web">
        <Tit mono="03 · Guías para leer aquí" h2="Guías rápidas" />
        <Lista clase="herrs" filtro todas="Todas" recoge={6} etiqueta="las guías rápidas" buscar="Busca en las guías rápidas…"
          items={rapidas.map((g) => item(g, (c) => <GuiaLeer key={g.slug} r={g} clase={c} tipo={`Guía · ${g.tema ?? ""}`} />))} />
      </section>
    ),
    skills: <section id="skills"><Tit mono="04 · Skills y plugins" h2="Skills para tu Claude" /><Lista clase="herrs" recoge={6} etiqueta="las skills" buscar="Busca una skill: diseño, SEO, memoria…" items={herrs(skills)} /></section>,
    mcp: <section id="mcp"><Tit mono="05 · MCP" h2="Conecta Claude con tus apps" /><Lista clase="herrs" recoge={6} etiqueta="los MCP" buscar="Busca un MCP: n8n, Excel, navegador…" items={herrs(mcp)} /></section>,
    herramientas: <section id="herramientas"><Tit mono="06 · Herramientas" h2="Apps, librerías y otros agentes" /><Lista clase="herrs" recoge={6} etiqueta="las herramientas" buscar="Busca una herramienta: vídeo, voz, datos…" items={herrs(herramientas)} /></section>,
    prompts: (
      <section id="prompts">
        <Tit mono="07 · Prompts" h2="Prompts para copiar y pegar" />
        <Lista clase="herrs" filtro todas="Todos" recoge={6} etiqueta="los packs" buscar="Busca un prompt: CV, finanzas, fotos…" items={prompts.map((p) => item(p, (c) => <Pack key={p.slug} r={p} clase={c} />))} />
      </section>
    ),
    posts: (
      <section id="posts">
        <Tit mono="08 · De mis posts" h2="Lo que prometí en mis vídeos" />
        <div className="herrs">{posts.map((g) => <GuiaLeer key={g.slug} r={g} clase="" tipo={`Palabra · ${g.tema ?? ""}`} />)}</div>
      </section>
    ),
    repos: (
      <section id="repos">
        <Tit mono={`Mapa de ${repos.length} repos`} h2="Herramientas open source para instalar y vender" />
        <Lista clase="herrs" buscar="Busca un repo: CRM, vídeo, chat…" items={repos.map((r) => item(r, (c) => (
          <a key={r.slug} className={`herr glass ${c}`.trim()} href={r.url ?? "#"} target="_blank" rel="noopener">
            <div className="herr-cab"><span className="tipo">{r.tema}</span>{r.estrellas && <span className="herr-meta">★ {r.estrellas}</span>}</div>
            <h3>{r.titulo}</h3><span className="bajar">Ver en GitHub →</span>
          </a>
        )))} />
      </section>
    ),
  };

  return <div className="bib-o">{vistas[seccion] ?? vistas.inicio}</div>;
}

"use client";
// Ficha de cada guía rápida y cada post, igual que la original (Biblioteca de recursos/web/guia.js; Cristian, 3 nov):
// portada con logos, «En corto» con «Ir directo a», índice «En esta guía», ficha con iconos, usos en tarjetas, partes
// numeradas, pasos que se marcan, prompts con huecos, siguiente paso de la ruta y «Sigue leyendo». Mismo marcado y mismo
// CSS (styles/guia-original.css, copiado con scripts/copiar-css-biblioteca.mjs --guia), dentro de .bib-o.
// Sin innerHTML: el texto pasa por adornar() (solo <b>, enlaces seguros, github.com y comandos).
import Link from "next/link";
import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  adornar, atajosDe, dosCifras, huecos, iconoFicha, partirTarjeta, tipoParte,
  type IconoGuia, type Logo, type Seccion, type SiguientePaso,
} from "@/lib/recursos/guia";

const ICONO: Record<IconoGuia, ReactNode> = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  ojo: <><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4M12 17.5v.01" /></>,
  prompt: <path d="M4 17l6-5-6-5M12 19h8" />,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  instalar: <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 19h16" />,
  escalera: <path d="M4 20h5v-5h5v-5h5V5" />,
  lista: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  libro: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5" />,
  duda: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></>,
  persona: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  caja: <path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" />,
  dinero: <><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></>,
  enlace: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  no: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  rayo: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  ruta: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
};
const Svg = ({ id }: { id: IconoGuia }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONO[id]}</svg>
);

function Texto({ t }: { t: string }) {
  return (
    <>
      {adornar(t).map((x, i) =>
        x.tipo === "b" ? <b key={i}>{x.texto}</b>
          : x.tipo === "cmd" ? <code key={i} className="g-cmd">{x.texto}</code>
            : x.tipo === "a" ? (x.href ? (x.href.startsWith("/") ? <Link key={i} href={x.href}>{x.texto}</Link> : <a key={i} href={x.href} target="_blank" rel="noopener noreferrer">{x.texto}</a>) : <span key={i}>{x.texto}</span>)
              : <Fragment key={i}>{x.texto}</Fragment>,
      )}
    </>
  );
}

export function PlacaLogo({ l }: { l: Logo }) {
  return (
    <span className="placa-logo" title={l.n}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {l.img ? <img src={`/logos/${l.img}.svg`} alt="" />
        : l.letra ? <b style={{ color: l.c }}>{l.letra}</b>
          : <i style={{ "--c": l.c, "--logo": `url(/logos/${l.f}.svg)` } as CSSProperties} />}
    </span>
  );
}

// Pasos que se marcan como hechos: se guardan en el navegador de cada persona (pasos:<slug>:<parte>), como la original
function Pasos({ clave, pasos }: { clave: string; pasos: string[] }) {
  const [hechos, setHechos] = useState<number[]>([]);
  useEffect(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(clave) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lo guardado solo existe en el navegador
      if (Array.isArray(v)) setHechos(v.filter((n): n is number => typeof n === "number"));
    } catch { /* sin almacenamiento: empieza sin marcar */ }
  }, [clave]);
  const cambiar = (j: number) => {
    const nuevos = hechos.includes(j) ? hechos.filter((x) => x !== j) : [...hechos, j].sort((a, b) => a - b);
    setHechos(nuevos);
    try { localStorage.setItem(clave, JSON.stringify(nuevos)); } catch { /* modo privado: se marca igual, sin guardar */ }
  };
  const n = hechos.filter((j) => j < pasos.length).length;
  return (
    <>
      <div className={`g-progreso${n === pasos.length ? " completo" : ""}`}><span><b>{n}</b> de {pasos.length} hechos</span><i><em style={{ width: `${(n / pasos.length) * 100}%` }} /></i></div>
      <ol className="g-pasos">
        {pasos.map((x, j) => {
          const hecho = hechos.includes(j);
          return (
            <li key={j} className={hecho ? "hecho" : ""}>
              <button type="button" aria-pressed={hecho} title="Marcar como hecho" onClick={() => cambiar(j)}><b>{j + 1}</b><i><Svg id="check" /></i></button>
              <p><Texto t={x} /></p>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Prompt({ t, c }: { t: string; c: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    void navigator.clipboard.writeText(c).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    }).catch(() => {});
  };
  return (
    <div className="g-prompt glass">
      <div className="g-prompt-cab"><i><Svg id="prompt" /></i><span>{t}</span><button type="button" className={copiado ? "hecho" : ""} onClick={copiar}>{copiado ? "¡Copiado!" : "Copiar prompt"}</button></div>
      <pre><code>{huecos(c).map((h, i) => (h.hueco ? <mark key={i} className="g-hueco">{h.texto}</mark> : <Fragment key={i}>{h.texto}</Fragment>))}</code></pre>
    </div>
  );
}

// Índice fijo al lado (solo en pantallas anchas): marca la parte que estás leyendo
function Indice({ atajos }: { atajos: [string, string][] }) {
  const [actual, setActual] = useState(0);
  useEffect(() => {
    const marcar = () => {
      let a = 0;
      atajos.forEach(([id], i) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 140) a = i; });
      setActual(a);
    };
    marcar();
    window.addEventListener("scroll", marcar, { passive: true });
    return () => window.removeEventListener("scroll", marcar);
  }, [atajos]);
  return (
    <nav className="g-indice" aria-label="En esta guía">
      <span className="g-etq">En esta guía</span>
      {atajos.map(([id, t], i) => <a key={id} href={`#${id}`} className={i === actual ? "activo" : undefined}>{t}</a>)}
    </nav>
  );
}

export type GuiaDatos = {
  slug: string; titulo: string; tema: string | null; d: string | null; min: number | null; post: string | null; esPost: boolean;
  secciones: Seccion[]; faq: { q: string; a: string }[]; ficha: [string, string][] | null; fichaNombre: string | null;
  usos: { e: string; c: string; t: string; d: string }[] | null;
};
export type Relacionada = { slug: string; titulo: string; tema: string | null; min: number | null; logo: Logo | null };

export function GuiaOriginal({ g, logos, siguiente, relacionadas }: { g: GuiaDatos; logos: Logo[]; siguiente: SiguientePaso | null; relacionadas: Relacionada[] }) {
  const pasos = g.secciones.reduce((t, s) => t + (s.pasos?.length ?? 0), 0);
  const prompts = g.secciones.reduce((t, s) => t + (s.prompts?.length ?? 0), 0);
  const atajos = atajosDe(g);
  const tags = [g.tema, ...logos.map((l) => l.n)].filter((t, i, todas): t is string => !!t && todas.indexOf(t) === i);

  return (
    <div className="bib-o guia-o">
      <main className="lectura" id="guia">
        <Link className="volver" href={`/biblioteca?seccion=${g.esPost ? "posts" : "rapidas"}`}>← Volver a la biblioteca</Link>

        <header className="g-portada" style={{ "--marca": "#0070f8" } as CSSProperties}>
          {!!logos.length && <div className="g-logos">{logos.map((l) => <PlacaLogo key={l.n} l={l} />)}</div>}
          <div className="meta">
            <span className="tipo">{g.esPost ? `Recurso · ${g.post ?? g.tema ?? ""}` : `Guía · ${g.tema ?? ""}`}</span>
            {g.min !== null && <span className="g-dato"><Svg id="reloj" />{g.min} min</span>}
            {!!pasos && <span className="g-dato">{pasos} pasos</span>}
            {!!prompts && <span className="g-dato">{prompts} {prompts === 1 ? "prompt" : "prompts"}</span>}
          </div>
          <h1>{g.titulo}</h1>
        </header>

        <div className="g-corto glass">
          <span className="g-etq">En corto</span>
          {g.d && <p className="g-resumen"><Texto t={g.d} /></p>}
          <span className="g-etq">Ir directo a</span>
          <nav className="g-atajos">
            {atajos.map(([id, t], i) => <a key={id} href={`#${id}`}><em>{dosCifras(i + 1)}</em><span>{t}</span><Svg id="flecha" /></a>)}
          </nav>
          <div className="g-tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
        </div>

        {g.ficha && (
          <section id="ficha" className="g-ficha glass">
            <span className="g-etq g-etq-pastilla">Ficha</span>
            {g.fichaNombre && <h2>{g.fichaNombre}</h2>}
            <dl>{g.ficha.map(([k, v], i) => <div key={i}><dt><i><Svg id={iconoFicha(k)} /></i>{k}</dt><dd><Texto t={v} /></dd></div>)}</dl>
          </section>
        )}

        {g.usos && (
          <section id="usos">
            <span className="g-etq">Para qué lo vas a usar</span>
            <div className="g-usos">
              {g.usos.map((u, i) => <div key={i} className={`g-uso uso-${u.c}`}><span className="g-uso-etq">{u.e}</span><h3>{u.t}</h3><p><Texto t={u.d} /></p></div>)}
            </div>
          </section>
        )}

        {g.secciones.map((s, i) => {
          const [icono, etiqueta] = tipoParte(s);
          return (
            <section key={i} id={`parte-${i + 1}`} className="g-parte">
              <span className="g-num"><i><Svg id={icono} /></i>{dosCifras(i + 1)} · {etiqueta}</span>
              <h2>{s.h}</h2>
              {(s.p ?? []).map((p, j) => <p key={j}><Texto t={p} /></p>)}
              {s.lista && (
                <ul className="g-lista">
                  {s.lista.map((x, j) => {
                    const { titulo, texto } = partirTarjeta(x);
                    return <li key={j} className="g-tarjeta glass"><i className="g-check"><Svg id="check" /></i><div>{titulo && <b><Texto t={titulo} /></b>}<span><Texto t={texto} /></span></div></li>;
                  })}
                </ul>
              )}
              {s.pasos && <Pasos clave={`pasos:${g.slug}:${i}`} pasos={s.pasos} />}
              {(s.prompts ?? []).map((x, j) => <Prompt key={j} t={x.t} c={x.c} />)}
              {s.aviso && <div className="g-aviso"><i><Svg id="ojo" /></i><p><b>Ojo:</b> <Texto t={s.aviso} /></p></div>}
            </section>
          );
        })}

        {!!g.faq.length && (
          <section id="preguntas" className="g-parte">
            <span className="g-num"><i><Svg id="duda" /></i>{dosCifras(g.secciones.length + 1)} · Dudas</span>
            <h2>Preguntas frecuentes</h2>
            {g.faq.map((f, i) => <details key={i} className="glass"><summary>{f.q}</summary><p><Texto t={f.a} /></p></details>)}
          </section>
        )}

        {siguiente && (
          <Link className={`g-ruta glass ruta-${siguiente.color}`} href={siguiente.enlace}>
            <span className="g-ruta-etq"><Svg id="ruta" />Ruta · {siguiente.ruta} · paso {siguiente.paso} de {siguiente.total}</span>
            <div className="g-ruta-barra"><em style={{ width: `${(siguiente.paso / siguiente.total) * 100}%` }} /></div>
            {siguiente.fin
              ? <><h3>¡Terminaste la ruta!</h3><p>Elige otra ruta para seguir aprendiendo.</p><span className="g-ruta-boton">Ver las rutas<Svg id="flecha" /></span></>
              : <><span className="g-ruta-sig">Siguiente paso</span><h3>{siguiente.titulo}</h3>{siguiente.d && <p><Texto t={siguiente.d} /></p>}<span className="g-ruta-boton">Seguir con la ruta<Svg id="flecha" /></span></>}
          </Link>
        )}

        {!!relacionadas.length && (
          <section className="relacionadas">
            <span className="g-etq">Sigue leyendo</span>
            <div className="rel">
              {relacionadas.map((x) => (
                <Link key={x.slug} className="glass" href={`/recursos/${x.slug}`}>
                  {x.logo && <PlacaLogo l={x.logo} />}<span className="tipo">{x.tema}</span><b>{x.titulo}</b>{x.min !== null && <small>{x.min} min</small>}
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <div className="g-indice-col"><Indice atajos={atajos} /></div>
    </div>
  );
}

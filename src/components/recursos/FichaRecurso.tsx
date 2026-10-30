// Ficha de un recurso de la Biblioteca (Fase 6 · A3b): /recursos/[slug]. No tiene maqueta propia: usa los componentes
// de src/components/ui/ ya hechos y probados (Ficha, UsosTarjetas, Aviso, BloquePrompt), como pide el plan (Fase 6).
// El texto de la Biblioteca se pinta sin innerHTML (Html: solo <b> y enlaces seguros).
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Aviso } from "@/components/ui/Aviso";
import { BloquePrompt } from "@/components/ui/BloquePrompt";
import { Ficha, type FilaFicha } from "@/components/ui/Ficha";
import { UsosTarjetas, type ColorUso } from "@/components/ui/UsosTarjetas";
import { trozosHtml } from "@/lib/recursos/biblioteca";
import type { Recurso } from "@/lib/recursos/datos";

export function Html({ texto }: { texto: string }) {
  return (
    <>
      {trozosHtml(texto).map((t, i) =>
        t.tipo === "b" ? <b key={i}>{t.texto}</b>
          : t.tipo === "a" ? (t.href ? (t.href.startsWith("/") ? <Link key={i} href={t.href}>{t.texto}</Link> : <a key={i} href={t.href} target="_blank" rel="noopener noreferrer">{t.texto}</a>) : <span key={i}>{t.texto}</span>)
          : <span key={i}>{t.texto}</span>,
      )}
    </>
  );
}

type Seccion = { h?: string; p?: string[]; lista?: string[]; pasos?: string[]; aviso?: string; prompts?: ({ t?: string; c?: string } | string)[] };
const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const textoDe = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
const dolares = (n: number) => `$${n >= 1000 ? `${(n / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })}k` : n}`;

function Secciones({ secciones }: { secciones: Seccion[] }) {
  return (
    <>
      {secciones.map((s, i) => (
        <section key={i} className="ficha-sec">
          {s.h && <h2>{s.h}</h2>}
          {s.aviso && <Aviso><Html texto={s.aviso} /></Aviso>}
          {lista<string>(s.p).map((p, j) => <p key={j}><Html texto={p} /></p>)}
          {!!s.lista?.length && <ul>{s.lista.map((l, j) => <li key={j}><Html texto={l} /></li>)}</ul>}
          {!!s.pasos?.length && <ol>{s.pasos.map((l, j) => <li key={j}><Html texto={l} /></li>)}</ol>}
          {lista<Seccion["prompts"] extends (infer U)[] | undefined ? U : never>(s.prompts).map((p, j) =>
            typeof p === "string" ? <BloquePrompt key={j} titulo={`Prompt ${j + 1}`} texto={p} /> : <BloquePrompt key={j} titulo={p.t ?? `Prompt ${j + 1}`} texto={p.c ?? ""} />,
          )}
        </section>
      ))}
    </>
  );
}

export function FichaRecurso({ r, titulos, portada }: { r: Recurso; titulos: Map<string, string>; portada: string | null }) {
  const d = r.datos;
  const desc = textoDe(d.d);
  const para = textoDe(d.para);
  const url = textoDe(d.url);
  const filas: FilaFicha[] = [];

  if (r.tipo === "Guía" && typeof d.pags === "number") filas.push({ nombre: "Páginas", valor: d.pags });
  if (r.tipo === "Repo") {
    const setup = lista<number>(d.setup), mensual = lista<number>(d.mensual);
    filas.push(
      { nombre: "Categoría", valor: r.tema ?? "—" },
      { nombre: "Estrellas en GitHub", valor: `${String(d.estrellas).replace(".", ",")}k` },
      { nombre: "Facilidad de instalación", valor: `${d.instalacion} de 10` },
      { nombre: "Dificultad de venta", valor: `${d.venta} de 10` },
      { nombre: "Setup", valor: setup.length === 2 ? `${dolares(setup[0])} – ${dolares(setup[1])}` : "—" },
      { nombre: "Mensualidad", valor: mensual.length === 2 ? `${dolares(mensual[0])} – ${dolares(mensual[1])}` : "—" },
    );
  }
  if (["Skill", "MCP", "Herramienta"].includes(r.tipo)) {
    if (textoDe(d.repo)) filas.push({ nombre: "Repositorio", valor: String(d.repo) });
    if (textoDe(d.estrellas)) filas.push({ nombre: "Estrellas", valor: String(d.estrellas) });
    if (textoDe(d.licencia)) filas.push({ nombre: "Licencia", valor: String(d.licencia) });
  }
  for (const [nombre, valor] of lista<[string, string]>(d.ficha)) filas.push({ nombre, valor: <Html texto={valor} /> });
  const usos = lista<{ e: string; c: ColorUso; t: string; d: string }>(d.usos).map((u) => ({ etiqueta: u.e, color: u.c, titulo: u.t, texto: u.d }));
  const faq = lista<{ q: string; a: string }>(d.faq);

  return (
    <article className="ficha-rec">
      <Link className="volver" href="/biblioteca"><Icon nombre="izquierda" /> Volver a la Biblioteca</Link>
      <div className="tit"><div><span className="mono">{r.tipo}{r.tema ? ` · ${r.tema}` : ""}</span><h1>{r.titulo}</h1>{desc && <p>{desc}</p>}</div></div>

      {portada && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ficha-portada" src={portada} alt="" width={1280} height={720} />
      )}
      {r.tipo === "Clase" && textoDe(d.img) && (
        <a className="ficha-video glass" href={url ?? "#"} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={String(d.img)} alt="" width={480} height={360} />
          <span className="play" aria-hidden="true"><Icon nombre="play" /></span>
        </a>
      )}

      <div className="fila-botones ficha-acciones">
        {r.tipo === "Guía" && textoDe(d.pdf) && <a className="btn" href={`/api/recursos/${r.slug}`}><Icon nombre="descarga" /> Descargar el PDF</a>}
        {r.tipo === "Clase" && url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Ver la clase <Icon nombre="externo" /></a>}
        {r.tipo !== "Clase" && url && <a className="btn-sec" href={url} target="_blank" rel="noopener noreferrer"><Icon nombre="github" /> Ver en GitHub</a>}
      </div>

      {para && <Aviso><b>Para qué te sirve:</b> {para}</Aviso>}
      {!!filas.length && <Ficha titulo={d.fichaNombre ? String(d.fichaNombre) : "Ficha"} filas={filas} />}
      {!!usos.length && <UsosTarjetas usos={usos} />}

      {r.tipo === "Ruta" && (
        <section className="ficha-sec">
          <h2>Los pasos, en orden</h2>
          <ol>{lista<string>(d.pasos).map((p) => <li key={p}><Link href={`/recursos/${p}`}>{titulos.get(p) ?? p}</Link></li>)}</ol>
        </section>
      )}
      {r.tipo === "Prompts" && (
        <section className="ficha-sec">
          <h2>Los prompts</h2>
          {lista<{ t: string; c: string }>(d.prompts).map((p, i) => <BloquePrompt key={i} titulo={p.t} texto={p.c} />)}
        </section>
      )}
      {["Skill", "MCP", "Herramienta"].includes(r.tipo) && lista<{ donde: string; c: string }>(d.cmds).length > 0 && (
        <section className="ficha-sec">
          <h2>Cómo se instala</h2>
          {lista<{ donde: string; c: string }>(d.cmds).map((c, i) => <BloquePrompt key={i} titulo={c.donde} texto={c.c} />)}
        </section>
      )}
      <Secciones secciones={lista<Seccion>(d.secciones)} />
      {!!faq.length && (
        <section className="ficha-sec">
          <h2>Preguntas frecuentes</h2>
          {faq.map((f, i) => <details key={i} className="faq glass"><summary>{f.q}</summary><p><Html texto={f.a} /></p></details>)}
        </section>
      )}
    </article>
  );
}

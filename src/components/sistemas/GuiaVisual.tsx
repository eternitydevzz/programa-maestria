"use client";
// Guía visual de instalación de un sistema, con el diseño de las guías de la biblioteca:
// en corto, ficha, usos, partes numeradas, pasos que se marcan como hechos, código con «Copiar» y dudas.
import Link from "next/link";
import { useState } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { alternarHecho, useHechos } from "@/components/Progreso";
import { copiar, REPO_EN_TEXTO } from "@/components/sistemas/Repo";
import type { Codigo, GuiaVisual as Guia, PasoGuia, SeccionGuia, TipoSeccion } from "@/lib/tipos";

const PARTES: Record<TipoSeccion, { etq: string; icono: NombreIcono }> = {
  contexto: { etq: "Contexto", icono: "libro" },
  requisitos: { etq: "Antes de empezar", icono: "capas" },
  instalacion: { etq: "Instalación", icono: "terminal" },
  variables: { etq: "Configuración", icono: "llave" },
  seguridad: { etq: "Seguridad", icono: "escudo" },
  errores: { etq: "Si algo falla", icono: "pregunta" },
  adaptar: { etq: "Personaliza", icono: "herramienta" },
};
const ICONOS_FICHA: Record<string, NombreIcono> = {
  "Qué es": "libro",
  "Para quién": "usuario",
  Necesitas: "capas",
  Tiempo: "reloj",
  "Cuánto cuesta": "dolar",
};

// Etiquetas de requisito: verde lo obligatorio, gris lo opcional, naranja lo que depende de otra cosa
const tonoEtiqueta = (etq: string) => (etq === "Obligatoria" ? "obligatoria" : etq === "Opcional" ? "opcional" : "condicion");

const idPaso = (slug: string, seccion: string, i: number) => `${slug}:${seccion}:${i}`;
const idsPasos = (slug: string, guia: Guia): string[] =>
  guia.secciones.flatMap((s) => (s.pasos ?? []).map((_, i) => idPaso(slug, s.id, i)));

// Los textos de las guías son contenido propio con HTML en línea (<b>, <code>, <a>)
function Html({ html, como = "span" }: { html: string; como?: "span" | "p" | "dd" }) {
  const Etiqueta = como;
  return <Etiqueta dangerouslySetInnerHTML={{ __html: html }} />;
}

// Código con las URLs de repos privados difuminadas, igual que el panel de GitHub
function TextoCodigo({ c }: { c: string }) {
  const partes = c.split(new RegExp(`(${REPO_EN_TEXTO.source})`, "g"));
  return (
    <>
      {partes.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} className="censura">
            {p}
          </span>
        ) : (
          p
        ),
      )}
    </>
  );
}

function BloqueCodigo({ codigo }: { codigo: Codigo }) {
  const [estado, setEstado] = useState<"" | "ok" | "error">("");
  const alCopiar = async () => {
    setEstado((await copiar(codigo.c)) ? "ok" : "error");
    setTimeout(() => setEstado(""), 1800);
  };
  return (
    <div className="g-codigo">
      <div className="g-codigo-cab">
        <i>
          <Icon nombre="terminal" />
        </i>
        <span>{codigo.titulo}</span>
        <button type="button" onClick={alCopiar} className={estado === "ok" ? "hecho" : undefined} aria-live="polite">
          <Icon nombre={estado === "ok" ? "check" : "copiar"} /> {estado === "ok" ? "Copiado" : estado === "error" ? "No se pudo" : "Copiar"}
        </button>
      </div>
      <pre>
        <code>
          <TextoCodigo c={codigo.c} />
        </code>
      </pre>
    </div>
  );
}

function Progreso({ hechos, total, compacto }: { hechos: number; total: number; compacto?: boolean }) {
  const pct = total ? Math.round((hechos / total) * 100) : 0;
  return (
    <div className={`g-progreso${hechos === total && total > 0 ? " completo" : ""}${compacto ? " compacto" : ""}`}>
      <span>
        <b>{hechos}</b> de {total} {compacto ? "hechos" : "pasos hechos"}
      </span>
      <i>
        <em style={{ width: `${pct}%` }} />
      </i>
    </div>
  );
}

function Pasos({ slug, seccion, pasos, hechos }: { slug: string; seccion: string; pasos: PasoGuia[]; hechos: string[] }) {
  return (
    <ol className="g-pasos">
      {pasos.map((paso, i) => {
        const id = idPaso(slug, seccion, i);
        const hecho = hechos.includes(id);
        const texto = typeof paso === "string" ? paso : paso.t;
        const codigo = typeof paso === "string" ? [] : (paso.codigo ?? []);
        return (
          <li key={id} className={hecho ? "hecho" : undefined}>
            <button
              type="button"
              onClick={() => alternarHecho(id)}
              aria-pressed={hecho}
              aria-label={hecho ? `Paso ${i + 1} hecho. Desmarcar` : `Marcar el paso ${i + 1} como hecho`}
            >
              <b>{i + 1}</b>
              <i>
                <Icon nombre="check" />
              </i>
            </button>
            <div>
              <Html html={texto} como="p" />
              {codigo.map((c) => (
                <BloqueCodigo key={c.titulo} codigo={c} />
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Parte({ slug, seccion, numero, etiqueta, hechos }: { slug: string; seccion: SeccionGuia; numero: number; etiqueta: string; hechos: string[] }) {
  const { icono } = PARTES[seccion.tipo];
  const pasos = seccion.pasos ?? [];
  const hechosAqui = pasos.filter((_, i) => hechos.includes(idPaso(slug, seccion.id, i))).length;
  return (
    <section className="g-parte" id={seccion.id}>
      <span className="g-num">
        <i>
          <Icon nombre={icono} />
        </i>
        {String(numero).padStart(2, "0")} · {etiqueta}
      </span>
      <h2>{seccion.h}</h2>
      {seccion.p?.map((p) => <Html key={p} html={p} como="p" />)}
      {pasos.length > 0 && (
        <>
          <Progreso hechos={hechosAqui} total={pasos.length} compacto />
          <Pasos slug={slug} seccion={seccion.id} pasos={pasos} hechos={hechos} />
        </>
      )}
      {seccion.lista && (
        <ul className="g-lista">
          {seccion.lista.map((item) => (
            <li key={item} className="g-tarjeta glass">
              <span className={`g-check${seccion.tipo === "seguridad" ? " escudo" : ""}`}>
                <Icon nombre={seccion.tipo === "seguridad" ? "escudo" : "check"} />
              </span>
              <Html html={item} />
            </li>
          ))}
        </ul>
      )}
      {seccion.tarjetas && (
        <div className="g-fichas">
          {seccion.tarjetas.map((t) => (
            <article key={t.t} className="g-ficha-item glass">
              <div className="g-ficha-cab">
                {t.mono ? <code className="g-var">{t.t}</code> : <strong>{t.t}</strong>}
                {t.etq && <span className={`g-pastilla ${tonoEtiqueta(t.etq)}`}>{t.etq}</span>}
              </div>
              <Html html={t.d} como="p" />
              {t.extra && (
                <p className="g-donde">
                  <b>Dónde:</b> <Html html={t.extra} />
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      {seccion.aviso && (
        <div className="g-aviso">
          <i>
            <Icon nombre="aviso" />
          </i>
          <Html html={seccion.aviso} como="p" />
        </div>
      )}
      {seccion.faq?.map((f) => (
        <details key={f.q} className="g-duda glass">
          <summary>{seccion.tipo === "errores" ? <code>{f.q}</code> : f.q}</summary>
          <Html html={f.a} como="p" />
        </details>
      ))}
      {seccion.nota && <Html html={seccion.nota} como="p" />}
    </section>
  );
}

export function GuiaVisual({ slug, guia }: { slug: string; guia: Guia }) {
  const hechos = useHechos();
  const ids = idsPasos(slug, guia);
  const totalHechos = ids.filter((id) => hechos.includes(id)).length;
  const instalacion = guia.secciones.filter((s) => s.tipo === "instalacion");

  return (
    <div className="gv">
      <section className="g-corto glass" id="en-corto">
        <span className="g-etq">En corto</span>
        <p className="g-resumen">{guia.resumen}</p>
        <span className="g-etq">Tu instalación</span>
        <Progreso hechos={totalHechos} total={ids.length} />
        <span className="g-etq g-etq-atajos">Ir directo a</span>
        <nav className="g-atajos" aria-label="Partes de la guía">
          {guia.secciones.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.h}
            </a>
          ))}
        </nav>
      </section>

      <section className="g-ficha glass" id="ficha">
        <span className="g-etq g-etq-pastilla">Ficha</span>
        <dl>
          {guia.ficha.map(([clave, valor]) => (
            <div key={clave}>
              <dt>
                <i>
                  <Icon nombre={ICONOS_FICHA[clave] ?? "check"} />
                </i>
                {clave}
              </dt>
              <Html html={valor} como="dd" />
            </div>
          ))}
        </dl>
      </section>

      <section className="g-usos-parte" id="para-que">
        <span className="g-etq">Para qué lo vas a usar</span>
        <div className="g-usos">
          {guia.usos.map((u) => (
            <article key={u.t} className={`g-uso uso-${u.c}`}>
              <span className="g-uso-etq">{u.e}</span>
              <h3>{u.t}</h3>
              <p>{u.d}</p>
            </article>
          ))}
        </div>
      </section>

      {guia.secciones.map((s, i) => {
        const paso = instalacion.indexOf(s);
        const etiqueta = paso >= 0 ? `Paso ${paso + 1} de ${instalacion.length}` : PARTES[s.tipo].etq;
        return <Parte key={s.id} slug={slug} seccion={s} numero={i + 1} etiqueta={etiqueta} hechos={hechos} />;
      })}

      <Link href="/maestro" className="g-ayuda glass">
        <i>
          <Icon nombre="maestro" />
        </i>
        <span>
          <b>¿Te atascaste?</b> Pregúntale a Maestro con el mensaje de error exacto.
        </span>
        <Icon nombre="derecha" />
      </Link>
    </div>
  );
}

"use client";
// Guía visual de instalación de un sistema: todo se hace pegando prompts en Claude Code.
// Mismo diseño que las guías de la biblioteca: en corto, usos, pasos que se marcan como hechos y dudas.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon, type NombreIcono } from "@/components/Icon";
import { alternarHecho, useHechos } from "@/components/Progreso";
import { copiar, REPO_EN_TEXTO } from "@/components/sistemas/Repo";
import type { GuiaComun, GuiaVisual as Guia, PasoPrompt, SeccionGuia, TipoSeccion } from "@/lib/tipos";

const ICONOS_DETALLE: Record<TipoSeccion, NombreIcono> = {
  contexto: "libro",
  requisitos: "capas",
  instalacion: "terminal",
  variables: "llave",
  seguridad: "escudo",
  errores: "pregunta",
  adaptar: "herramienta",
};
const ICONOS_NECESITAS: NombreIcono[] = ["maestro", "reloj", "dolar", "enviar"];

// Huecos a rellenar ([TU EMAIL]) y repos privados (difuminados) dentro de un prompt
const PARTES_PROMPT = new RegExp(`(\\[(?:TU|PEGA)[^\\]]*\\]|${REPO_EN_TEXTO.source})`, "g");

// Los textos de las guías son contenido propio con HTML en línea (<b>, <code>, <a>)
function Html({ html, como = "span" }: { html: string; como?: "span" | "p" }) {
  const Etiqueta = como;
  return <Etiqueta dangerouslySetInnerHTML={{ __html: html }} />;
}

function TextoPrompt({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(PARTES_PROMPT).map((p, i) => {
        if (i % 2 === 0) return p;
        return (
          <span key={i} className={p.startsWith("[") ? "g-hueco" : "censura"}>
            {p}
          </span>
        );
      })}
    </>
  );
}

function TarjetaPrompt({ texto, titulo = "Copia y pega en Claude Code" }: { texto: string; titulo?: string }) {
  const [estado, setEstado] = useState<"" | "ok" | "error">("");
  const alCopiar = async () => {
    setEstado((await copiar(texto)) ? "ok" : "error");
    setTimeout(() => setEstado(""), 1800);
  };
  return (
    <div className="g-prompt glass">
      <div className="g-prompt-cab">
        <i>
          <Icon nombre="maestro" />
        </i>
        <span>{titulo}</span>
        <button type="button" onClick={alCopiar} className={estado === "ok" ? "hecho" : undefined} aria-live="polite">
          <Icon nombre={estado === "ok" ? "check" : "copiar"} /> {estado === "ok" ? "Copiado" : estado === "error" ? "No se pudo" : "Copiar prompt"}
        </button>
      </div>
      <pre>
        <code>
          <TextoPrompt texto={texto} />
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

type PasoConId = PasoPrompt & { clave: string };

function Pasos({ pasos, hechos, rellenar }: { pasos: PasoConId[]; hechos: string[]; rellenar: (t: string) => string }) {
  return (
    <ol className="g-pasos">
      {pasos.map((paso, i) => {
        const hecho = hechos.includes(paso.clave);
        return (
          <li key={paso.clave} id={`paso-${paso.id}`} className={hecho ? "hecho" : undefined}>
            <button
              type="button"
              onClick={() => alternarHecho(paso.clave)}
              aria-pressed={hecho}
              aria-label={hecho ? `Paso ${i + 1} hecho. Desmarcar` : `Marcar el paso ${i + 1} como hecho`}
            >
              <b>{i + 1}</b>
              <i>
                <Icon nombre="check" />
              </i>
            </button>
            <div className="g-paso">
              <h3>{paso.h}</h3>
              <p className="g-porque">{rellenar(paso.porque)}</p>
              {paso.tu && (
                <p className="g-tu">
                  <Icon nombre="usuario" />
                  <span>
                    <b>Lo que haces tú:</b> {paso.tu}
                  </span>
                </p>
              )}
              <TarjetaPrompt texto={rellenar(paso.prompt)} />
              {paso.veras && (
                <p className="g-veras">
                  <Icon nombre="check" />
                  <span>
                    <b>Sabrás que salió bien cuando:</b> {rellenar(paso.veras)}
                  </span>
                </p>
              )}
              {paso.aviso && (
                <div className="g-aviso">
                  <i>
                    <Icon nombre="aviso" />
                  </i>
                  <Html html={paso.aviso} como="p" />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Parte({ id, numero, etiqueta, icono, h, children }: { id: string; numero: number; etiqueta: string; icono: NombreIcono; h: string; children: ReactNode }) {
  return (
    <section className="g-parte" id={id}>
      <span className="g-num">
        <i>
          <Icon nombre={icono} />
        </i>
        Parte {numero} · {etiqueta}
      </span>
      <h2>{h}</h2>
      {children}
    </section>
  );
}

// Referencia técnica (variables, errores…): va plegada porque Claude ya la conoce
function Detalle({ seccion }: { seccion: SeccionGuia }) {
  return (
    <section className="g-detalle" id={seccion.id}>
      <h3>
        <i>
          <Icon nombre={ICONOS_DETALLE[seccion.tipo]} />
        </i>
        {seccion.h}
      </h3>
      {seccion.p?.map((p) => <Html key={p} html={p} como="p" />)}
      {seccion.lista && (
        <ul className="g-lista">
          {seccion.lista.map((item) => (
            <li key={item} className="g-tarjeta glass">
              <span className="g-check">
                <Icon nombre="check" />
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
                {t.etq && <span className={`g-pastilla ${t.etq === "Obligatoria" ? "obligatoria" : t.etq === "Opcional" ? "opcional" : "condicion"}`}>{t.etq}</span>}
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

type Props = { slug: string; nombre: string; repo: string; guia: Guia; comun: GuiaComun };

export function GuiaVisual({ slug, nombre, repo, guia, comun }: Props) {
  const hechos = useHechos();
  const rellenar = (t: string) => t.replaceAll("{{REPO}}", repo).replaceAll("{{NOMBRE}}", nombre).replaceAll("{{CARPETA}}", slug);
  // La preparación se marca una sola vez y vale para todos los sistemas
  const preparacion = comun.preparacion.map((p) => ({ ...p, clave: `comun:${p.id}` }));
  const pasos = guia.pasos.map((p) => ({ ...p, clave: `${slug}:${p.id}` }));
  const todos = [...preparacion, ...pasos];
  const cuenta = (lista: PasoConId[]) => lista.filter((p) => hechos.includes(p.clave)).length;

  return (
    <div className="gv">
      <section className="g-corto glass" id="en-corto">
        <span className="g-etq">En corto</span>
        <p className="g-resumen">{guia.resumen}</p>
        <span className="g-etq">Cómo funciona esta guía</span>
        <ol className="g-como">
          <li>
            <b>1</b> Copias el prompt de cada paso.
          </li>
          <li>
            <b>2</b> Lo pegas en Claude Code.
          </li>
          <li>
            <b>3</b> Claude lo hace por ti. Tú solo inicias sesión y confirmas.
          </li>
        </ol>
        <span className="g-etq">Tu avance</span>
        <Progreso hechos={cuenta(todos)} total={todos.length} />
      </section>

      <section className="g-bloque" id="para-que">
        <span className="g-etq">Para qué sirve</span>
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

      <section className="g-bloque" id="necesitas">
        <span className="g-etq">Lo que necesitas</span>
        <div className="g-necesitas">
          {guia.necesitas.map((n, i) => (
            <article key={n.t} className="g-necesita glass">
              <i>
                <Icon nombre={ICONOS_NECESITAS[i % ICONOS_NECESITAS.length]} />
              </i>
              <strong>{n.t}</strong>
              <Html html={n.d} como="p" />
            </article>
          ))}
        </div>
      </section>

      <section className="g-bloque" id="palabras">
        <span className="g-etq">Palabras que vas a leer</span>
        <dl className="g-palabras">
          {comun.palabras.map((p) => (
            <div key={p.t} className="glass">
              <dt>{p.t}</dt>
              <dd>{p.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Parte id="preparacion" numero={1} etiqueta="Solo la primera vez" icono="herramienta" h="Prepara tu computadora y a Claude">
        <p>Si ya instalaste otro sistema antes, sáltate esta parte: ya está hecha.</p>
        <Progreso hechos={cuenta(preparacion)} total={preparacion.length} compacto />
        <Pasos pasos={preparacion} hechos={hechos} rellenar={rellenar} />
      </Parte>

      <Parte id="instalacion" numero={2} etiqueta="Paso a paso" icono="terminal" h={`Instala ${nombre}`}>
        <p>Pega cada prompt en Claude Code, uno detrás de otro, y espera a que termine antes de pasar al siguiente.</p>
        <Progreso hechos={cuenta(pasos)} total={pasos.length} compacto />
        <Pasos pasos={pasos} hechos={hechos} rellenar={rellenar} />
      </Parte>

      <Parte id="si-falla" numero={3} etiqueta="Si algo falla" icono="pregunta" h="¿Algo salió mal?">
        <p>No pasa nada: copia el error que te salió, pégalo en este prompt y Claude lo arregla.</p>
        <TarjetaPrompt texto={rellenar(guia.siFalla)} titulo="Si te sale un error" />
        <p>¿Cerraste Claude Code a mitad? Ábrelo de nuevo y pega esto para seguir donde lo dejaste:</p>
        <TarjetaPrompt texto={rellenar(comun.retomar)} titulo="Retoma donde lo dejaste" />
      </Parte>

      <Parte id="reglas" numero={4} etiqueta="Seguridad" icono="escudo" h="Reglas de oro">
        <ul className="g-lista">
          {guia.reglas.map((r) => (
            <li key={r} className="g-tarjeta glass">
              <span className="g-check escudo">
                <Icon nombre="escudo" />
              </span>
              <Html html={r} />
            </li>
          ))}
        </ul>
      </Parte>

      {guia.detalles && guia.detalles.length > 0 && (
        <details className="g-detalles glass" id="detalles">
          <summary>
            <span>
              <b>Detalles técnicos</b>
              <small>No hace falta leerlo: Claude ya lo sabe. Está aquí por si tienes curiosidad.</small>
            </span>
            <Icon nombre="abajo" />
          </summary>
          {guia.detalles.map((d) => (
            <Detalle key={d.id} seccion={d} />
          ))}
        </details>
      )}

      <Link href="/maestro" className="g-ayuda glass">
        <i>
          <Icon nombre="maestro" />
        </i>
        <span>
          <b>¿Tienes una duda?</b> Pregúntale a Maestro.
        </span>
        <Icon nombre="derecha" />
      </Link>
    </div>
  );
}

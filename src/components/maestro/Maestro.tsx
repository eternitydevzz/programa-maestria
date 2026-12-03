"use client";
// Chat de Maestro (Fase 6 · A3a), como maquetas/maestro.html: contador de usos de IA del día, saludo con las cifras
// reales del plan, respuestas con su origen («Respuesta rápida · no gasta tus usos» o «IA · usó 1 de tus usos de hoy»),
// 👍 / 👎, «No me sirve, pregúntale a la IA» y el aviso de límite (en el Club, con el popup de subir de plan).
import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { useSubirPlan } from "@/components/planes/PopupSubirPlan";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { valorarRespuesta } from "@/lib/acciones/maestro";
import { usoDevuelto } from "@/lib/maestro/maestro";

type Fuente = "guardada" | "ia" | "limite" | "sin_ia" | "tope";   // tope: las 50 respuestas guardadas del día (L3.7)
type Turno = { role: "user" | "assistant"; content: string; error?: boolean; fuente?: Fuente; pregunta?: string; voto?: boolean };
type Props = { nombre: string; club: boolean; modulos: number; clases: number; usos: { quedan: number; limite: number }; pregunta?: string; refs: RefModulo[] };

// Sin códigos de módulo a la vista (Cristian, 3 nov)
const SUGERENCIAS = ["¿Qué tengo que hacer esta semana?", "Resúmeme el módulo de Claude Code en 5 puntos", "¿Qué stack elijo para crear apps con IA?"];

// Los módulos que la IA nombra por su código (M04, B01): en pantalla salen con su título y enlazan a su página
export type RefModulo = { codigo: string; titulo: string; slug: string };
const Refs = createContext<Map<string, RefModulo>>(new Map());

// Negritas (**texto**), énfasis (*texto*, en color: sin cursiva) y códigos de módulo (M04, B01) convertidos en enlaces
// con el título del módulo (el código no se enseña; Cristian, 3 nov)
function Enlinea({ texto }: { texto: string }) {
  const refs = useContext(Refs);
  const partes = texto.split(/(\[[^\]\n]+\]\(\/[^)\s]*\)|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\b[MB]\d{2}\b)/g);
  return (
    <>
      {partes.map((p, i) => {
        // Enlaces de las respuestas sin IA (clases y Biblioteca): solo rutas de la propia plataforma
        const enlace = p.match(/^\[([^\]\n]+)\]\((\/[^)\s]*)\)$/);
        if (enlace && !enlace[2].startsWith("//")) return <Link key={i} href={enlace[2]} className="ref-modulo">{enlace[1]}</Link>;
        if (p.length > 4 && p.startsWith("**") && p.endsWith("**")) return <strong key={i}><Enlinea texto={p.slice(2, -2)} /></strong>;
        if (p.length > 2 && p.startsWith("*") && p.endsWith("*")) return <span key={i} className="enfasis"><Enlinea texto={p.slice(1, -1)} /></span>;
        if (/^[MB]\d{2}$/.test(p)) {
          const r = refs.get(p);
          return r ? <Link key={i} href={`/classroom/${r.slug}`} className="ref-modulo">{r.titulo}</Link> : "este módulo";
        }
        return p;
      })}
    </>
  );
}

// Markdown mínimo y seguro (sin innerHTML): párrafos y listas con "-" o "1."
function Respuesta({ texto }: { texto: string }) {
  const bloques: ReactNode[] = [];
  let lista: string[] = [];
  const cerrarLista = () => {
    if (lista.length) bloques.push(<ul key={`l${bloques.length}`}>{lista.map((l, i) => <li key={i}><Enlinea texto={l} /></li>)}</ul>);
    lista = [];
  };
  for (const linea of texto.split("\n")) {
    const item = linea.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (item) { lista.push(item[1]); continue; }
    cerrarLista();
    const limpia = linea.replace(/^#+\s*/, "").trim();
    if (limpia) bloques.push(<p key={`p${bloques.length}`}><Enlinea texto={limpia} /></p>);
  }
  cerrarLista();
  return <>{bloques}</>;
}

const Avatar = () => <span className="m-av" aria-hidden="true"><Icon nombre="maestro" /></span>;

// pregunta: la que llega desde Inicio (?p=), escrita en la caja pero sin enviar (enviar gasta un uso)
export function Maestro({ nombre, club, modulos, clases, usos: inicial, pregunta = "", refs }: Props) {
  const mapaRefs = useMemo(() => new Map(refs.map((r) => [r.codigo, r])), [refs]);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState(pregunta);
  const [pensando, setPensando] = useState(false);
  const [usos, setUsos] = useState(inicial);
  const yoRef = useRef<HTMLDivElement>(null);
  const { abrir } = useSubirPlan();

  // Solo al enviar (Cristian, 3 dic): tu pregunta sube bajo la barra y la respuesta se escribe debajo sin mover la página.
  // Antes seguía el final en cada trozo: el principio quedaba bajo la barra y el final tapado por la caja de escribir.
  useEffect(() => {
    if (turnos.length) yoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [turnos.length]);

  const preguntar = async (pregunta: string, forzarIA = false) => {
    const limpia = pregunta.trim();
    if (!limpia || pensando) return;
    // «No me sirve…»: repite la última pregunta sin su respuesta guardada
    const previos = turnos.filter((t) => !t.error && t.fuente !== "limite" && t.fuente !== "sin_ia" && t.fuente !== "tope");
    const historial: Turno[] = forzarIA ? previos.slice(0, -1) : [...previos, { role: "user", content: limpia }];
    setTurnos([...historial, { role: "assistant", content: "" }]);
    setTexto("");
    setPensando(true);
    const escribir = (t: Partial<Turno>) => setTurnos((a) => [...a.slice(0, -1), { ...a[a.length - 1], role: "assistant", ...t }]);
    try {
      const res = await fetch("/api/maestro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historial.map(({ role, content }) => ({ role, content })), forzarIA }),
      });
      if (!res.ok || !res.body) return escribir({ content: await res.text().catch(() => "Maestro no pudo responder."), error: true });
      const fuente = (res.headers.get("X-Fuente") ?? "ia") as Fuente;
      const preguntaId = res.headers.get("X-Pregunta") ?? undefined;
      const restantes = res.headers.get("X-Usos-Restantes");
      if (restantes !== null) setUsos((u) => ({ ...u, quedan: Math.max(0, Number(restantes) || 0) }));
      const lector = res.body.getReader();
      const decodificador = new TextDecoder();
      let acumulado = "";
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        acumulado += decodificador.decode(value, { stream: true });
        escribir({ content: acumulado, fuente, pregunta: preguntaId });
      }
      if (!acumulado.trim()) escribir({ content: "Maestro no devolvió respuesta. Prueba de nuevo.", error: true });
      // Claude falló o se negó y la ruta devolvió el uso: vuelve al contador y la respuesta no cuenta como de IA
      else if (fuente === "ia" && usoDevuelto(acumulado)) {
        escribir({ content: acumulado, error: true, fuente: undefined, pregunta: undefined });
        setUsos((u) => ({ ...u, quedan: Math.min(u.limite, u.quedan + 1) }));
      }
    } catch {
      escribir({ content: "Sin conexión con Maestro. Revisa tu internet y prueba de nuevo.", error: true });
    } finally {
      setPensando(false);
    }
  };

  const votar = async (i: number, util: boolean) => {
    const t = turnos[i];
    if (!t.pregunta || t.voto === util) return;
    setTurnos((a) => a.map((x, j) => (j === i ? { ...x, voto: util } : x)));
    const r = await valorarRespuesta(t.pregunta, util).catch(() => null);
    if (!r?.ok) setTurnos((a) => a.map((x, j) => (j === i ? { ...x, voto: t.voto } : x)));
  };

  const enviar = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void preguntar(texto); };
  const ultimaPregunta = [...turnos].reverse().find((t) => t.role === "user")?.content ?? "";
  const ultimaYo = turnos.findLastIndex((t) => t.role === "user");

  return (
    <Refs.Provider value={mapaRefs}>
    <div className="chat">
      {/* Portada en estilo D (Cristian, 3 nov): saludo, preguntas sugeridas y los usos de IA de hoy */}
      <section className="pd-lienzo portada-m pd-entra">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div className="pm-texto">
          <span className="pd-etiqueta">Herramientas IA · Tu tutor</span>
          <h1 className="pd-titular">Pregúntale a <em>Maestro</em></h1>
          <p className="pd-sub">Hola, {nombre}. Conozco los {modulos} módulos, las {clases} clases de tu plan y los Sistemas. Pregúntame lo que necesites de las clases.</p>
          <div className="sugeridas">
            {SUGERENCIAS.map((s) => <button key={s} type="button" disabled={pensando} onClick={() => preguntar(s)}>{s}</button>)}
          </div>
        </div>
        <div className="pm-usos" role="group" aria-label="Usos de IA de hoy">
          <span className="pd-etiqueta">Usos de IA hoy</span>
          <b>{usos.quedan}<small> / {usos.limite}</small></b>
          <BarraProgreso valor={usos.limite ? (usos.quedan / usos.limite) * 100 : 0} etiqueta="Usos de IA que te quedan hoy" />
          <small>Las respuestas rápidas no gastan usos.</small>
        </div>
      </section>

      {turnos.map((t, i) => {
        if (t.role === "user") return <div key={i} ref={i === ultimaYo ? yoRef : undefined} className="msg yo"><span className="yo-av" aria-hidden="true">{nombre.slice(0, 1).toUpperCase()}</span><div className="burbuja">{t.content}</div></div>;
        if (t.fuente === "limite")
          return (
            <div key={i} className="limite" role="status">
              Te quedan 0 de {usos.limite} usos de IA hoy. Maestro sigue respondiendo con respuestas guardadas.{" "}
              {club && <button type="button" className="enlace" onClick={() => abrir("10 usos de Maestro al día")}>En el programa completo tienes 10 al día →</button>}
            </div>
          );
        const ultima = i === turnos.length - 1;
        return (
          <div key={i} className={`msg${t.error ? " error" : ""}`}>
            <Avatar />
            <div className="burbuja glass">
              {t.fuente === "guardada" && <span className="tipo verde rapida">Respuesta rápida · no gasta tus usos</span>}
              {t.fuente === "ia" && <span className="tipo gris rapida">IA · usó 1 de tus usos de hoy</span>}
              {t.content ? <div className="respuesta-txt"><Respuesta texto={t.content} /></div> : <span className="escribiendo" aria-label="Maestro está pensando"><i /><i /><i /></span>}
              {t.pregunta && t.content && !(ultima && pensando) && (
                <div className="votos">
                  <button type="button" aria-pressed={t.voto === true} aria-label="Me sirve" onClick={() => votar(i, true)}>👍</button>
                  <button type="button" aria-pressed={t.voto === false} aria-label="No me sirve" onClick={() => votar(i, false)}>👎</button>
                  {t.fuente === "guardada" && ultima && (
                    <button type="button" className="enlace" disabled={pensando} onClick={() => preguntar(ultimaPregunta, true)}>No me sirve, pregúntale a la IA</button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <form className="escribir glass" onSubmit={enviar}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={4000} placeholder="Pregúntale a Maestro sobre tus clases…" aria-label="Tu pregunta" />
        <button type="submit" className="btn" disabled={pensando || !texto.trim()}>Enviar</button>
      </form>
      <p className="aviso-ia">
        Maestro usa IA (Claude) y puede equivocarse. Para dudas de tu caso, {club ? "agenda una llamada" : "llévalas al directo"}. Tus preguntas nos ayudan a mejorar las respuestas.
      </p>
    </div>
    </Refs.Provider>
  );
}

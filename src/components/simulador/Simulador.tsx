"use client";
// Simulador de ventas (plan §7.18, maqueta simulador.html): 1 · Escenario, 2 · Objetivo, «Empezar llamada» con lo que le
// queda hoy, la llamada (el cliente en inglés, con «Ayuda» y «Terminar») y la evaluación en español; debajo, el historial.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { DIFICULTAD, OBJETIVO, escenarioListo, type Escenario, type Evaluacion, type Objetivo, type Turno } from "@/lib/simulador/reglas";

export type Llamada = { id: string; objetivo: Objetivo; fecha: string; escenario: string; ciudad: string | null; puntuacion: number | null; evaluacion: Evaluacion | null };
type Props = { escenarios: Escenario[]; restantes: { limite: number; usadas: number }; historial: Llamada[]; conectado: boolean };

const cuando = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

async function pedir(cuerpo: object): Promise<{ ok: true; datos: Record<string, unknown> } | { ok: false; error: { codigo: string; mensaje: string } }> {
  return fetch("/api/simulador", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) })
    .then((r) => r.json()).catch(() => ({ ok: false, error: { codigo: "red", mensaje: "No hemos podido conectar. Inténtalo de nuevo." } }));
}

function VerEvaluacion({ e }: { e: Evaluacion }) {
  return (
    <div className="evaluacion">
      <div className="nota-sim"><b>{e.puntuacion}</b><span>/10</span></div>
      {[["Lo que hiciste bien", e.bien], ["Para mejorar", e.mejorar], ["Frases que te habrían servido", e.frases_utiles]].map(([t, l]) => (l as string[]).length ? (
        <div key={t as string}><span className="mono">{t as string}</span><ul>{(l as string[]).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      ) : null)}
    </div>
  );
}

export function Simulador({ escenarios, restantes, historial, conectado }: Props) {
  const router = useRouter();
  const listos = escenarios.filter(escenarioListo);
  const [escenario, setEscenario] = useState<string | null>(listos[0]?.id ?? null);
  const [objetivo, setObjetivo] = useState<Objetivo>("diagnostico");
  const [llamada, setLlamada] = useState<{ id: string; turnos: Turno[] } | null>(null);
  const [texto, setTexto] = useState("");
  const [consejo, setConsejo] = useState("");
  const [evaluacion, setEvaluacion] = useState<Evaluacion | null>(null);
  const [verHist, setVerHist] = useState<Llamada | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState<"" | "empezar" | "mensaje" | "ayuda" | "terminar">("");
  const quedan = Math.max(0, restantes.limite - restantes.usadas);

  const accion = async (tipo: typeof ocupado, cuerpo: object, alAcabar: (d: Record<string, unknown>) => void) => {
    setOcupado(tipo); setError("");
    const r = await pedir(cuerpo);
    setOcupado("");
    if (r.ok) alAcabar(r.datos); else setError(r.error.mensaje);
  };
  const empezar = () => escenario && accion("empezar", { accion: "empezar", escenarioId: escenario, objetivo }, (d) => { setLlamada({ id: d.llamadaId as string, turnos: d.turnos as Turno[] }); setEvaluacion(null); setConsejo(""); });
  const enviar = (e: React.FormEvent) => { e.preventDefault(); if (!llamada || !texto.trim()) return; const t = texto; setTexto(""); accion("mensaje", { accion: "mensaje", llamadaId: llamada.id, texto: t }, (d) => setLlamada({ ...llamada, turnos: d.turnos as Turno[] })); };
  const pedirAyuda = () => llamada && accion("ayuda", { accion: "ayuda", llamadaId: llamada.id }, (d) => setConsejo(d.ayuda as string));
  const terminar = () => llamada && window.confirm("¿Terminar la llamada y ver tu evaluación?") && accion("terminar", { accion: "terminar", llamadaId: llamada.id }, (d) => { setEvaluacion(d.evaluacion as Evaluacion); router.refresh(); });

  if (llamada) {
    const e = escenarios.find((x) => x.id === escenario);
    return (
      <section className="llamada glass">
        <div className="llamada-cab">
          <span className="mono">{OBJETIVO[objetivo].titulo} · {e?.nombre}{e?.ciudad ? ` · ${e.ciudad}` : ""}</span>
          {!evaluacion && <button type="button" className="btn-sec" disabled={!!ocupado} onClick={terminar}>{ocupado === "terminar" ? "Evaluando…" : "Terminar llamada"}</button>}
        </div>
        <div className="chat-sim" aria-live="polite">
          {llamada.turnos.map((t, i) => <p key={i} className={`burbuja ${t.rol}`}><span className="mono">{t.rol === "alumno" ? "Tú" : e?.nombre ?? "Cliente"}</span>{t.texto}</p>)}
          {ocupado === "mensaje" && <p className="burbuja cliente pensando">…</p>}
        </div>
        {consejo && <p className="consejo"><Icon nombre="pregunta" /> {consejo}</p>}
        {evaluacion ? (
          <>
            <VerEvaluacion e={evaluacion} />
            <button type="button" className="btn" onClick={() => { setLlamada(null); setEvaluacion(null); }}>Volver al Simulador</button>
          </>
        ) : (
          <form className="escribir-sim" onSubmit={enviar}>
            <input value={texto} onChange={(ev) => setTexto(ev.target.value)} maxLength={1000} placeholder="Write in English…" aria-label="Tu mensaje (en inglés)" disabled={!!ocupado} />
            <button type="submit" className="btn" disabled={!!ocupado || !texto.trim()}>Enviar</button>
            <button type="button" className="btn-sec" disabled={!!ocupado} onClick={pedirAyuda}>{ocupado === "ayuda" ? "Pensando…" : "Ayuda"}</button>
          </form>
        )}
        {error && <p className="error-sim" role="alert">{error}</p>}
      </section>
    );
  }

  return (
    <>
      {!conectado && <p className="aviso-sim glass"><Icon nombre="aviso" /> El Simulador aún no está conectado a la IA: muy pronto podrás practicar aquí. Mientras, mira los escenarios.</p>}
      <section className="paso-sim">
        <span className="mono">1 · Escenario</span><h2>¿Con quién practicas hoy?</h2>
        <div className="rejilla-sim">
          {escenarios.map((x) => {
            const listo = escenarioListo(x);
            return (
              <button key={x.id} type="button" className="escenario" aria-pressed={escenario === x.id} disabled={!listo} onClick={() => setEscenario(x.id)}>
                <span className={`tipo ${DIFICULTAD[x.dificultad].color}`}>{DIFICULTAD[x.dificultad].texto}</span>
                <h3>{x.nombre}</h3>
                <p>{x.ciudad ?? x.negocio}{!listo && " · en preparación"}</p>
              </button>
            );
          })}
        </div>
      </section>
      <section className="paso-sim">
        <span className="mono">2 · Objetivo</span><h2>¿Qué tipo de llamada?</h2>
        <div className="objetivos">
          {(Object.keys(OBJETIVO) as Objetivo[]).map((o) => (
            <button key={o} type="button" className="escenario" aria-pressed={objetivo === o} onClick={() => setObjetivo(o)}><h3>{OBJETIVO[o].titulo}</h3><p>{OBJETIVO[o].texto}</p></button>
          ))}
        </div>
        <div className="empezar">
          <button type="button" className="btn" disabled={!conectado || !escenario || quedan === 0 || !!ocupado} onClick={empezar}>{ocupado === "empezar" ? "Llamando…" : "Empezar llamada →"}</button>
          <span>{quedan === 0 ? `Has hecho tus ${restantes.limite} llamadas de hoy. Vuelve mañana.` : <>Te quedan <b>{quedan} de {restantes.limite}</b> llamadas hoy · la llamada es en inglés y la evaluación en español</>}</span>
        </div>
        {error && <p className="error-sim" role="alert">{error}</p>}
      </section>
      <section className="paso-sim">
        <span className="mono">Tu historial</span><h2>Llamadas anteriores</h2>
        {historial.length ? (
          <div className="hist">
            {historial.map((h) => (
              <div key={h.id} className="fila-h">
                <span className={`tipo ${h.objetivo === "cierre" ? "morado" : ""}`}>{h.objetivo === "cierre" ? "Cierre" : "Diagnóstico"}</span>
                {h.escenario}{h.ciudad ? ` · ${h.ciudad}` : ""}
                <span className="tenue" suppressHydrationWarning>{cuando(h.fecha)}</span>
                <b>{h.puntuacion === null ? "—" : `${h.puntuacion}/10`}</b>
                {h.evaluacion && <button type="button" className="enlace-azul" onClick={() => setVerHist(verHist?.id === h.id ? null : h)}>{verHist?.id === h.id ? "Ocultar" : "Ver evaluación →"}</button>}
                {verHist?.id === h.id && h.evaluacion && <VerEvaluacion e={h.evaluacion} />}
              </div>
            ))}
          </div>
        ) : <p className="tenue">Todavía no has hecho ninguna llamada.</p>}
      </section>
    </>
  );
}

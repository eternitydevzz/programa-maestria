"use client";
// Formulario y estado del entregable (maqueta clase.html, bloque 07): una caja «escribe aquí o pega un enlace» →
// «Enviado · esperando revisión» / «Aprobado» / «A corregir» con el feedback del equipo, y el historial de envíos.
import { useState, useTransition } from "react";
import { enviarEntregable } from "@/lib/acciones/entregables";
import type { MiEntregable } from "@/lib/datos/entregables";
import { puedeEnviar, separarEntrega } from "@/lib/entregables/reglas";

const ESTADO = {
  enviado: { texto: "Enviado · esperando revisión", clase: "" },
  aprobado: { texto: "Aprobado", clase: "verde" },
  a_corregir: { texto: "A corregir", clase: "naranja" },
} as const;

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

function Envio({ e }: { e: MiEntregable }) {
  return (
    <div className="ent-envio">
      <div className="ent-cab">
        <span className={`tipo ${ESTADO[e.estado].clase}`}>{ESTADO[e.estado].texto}</span>
        <small suppressHydrationWarning>Enviado el {fecha(e.creado_en)}</small>
      </div>
      {e.texto && <p className="ent-texto">{e.texto}</p>}
      {e.enlace && (
        <p className="ent-texto">
          <a href={e.enlace} target="_blank" rel="noopener noreferrer nofollow">{e.enlace}</a>
        </p>
      )}
      {e.feedback && (
        <div className="ent-feedback">
          <span className="mono">Feedback del equipo</span>
          <p>{e.feedback}</p>
        </div>
      )}
    </div>
  );
}

type Props = { claseId: string; historial: MiEntregable[]; puntosEnviar: number; puntosAprobar: number };

export function FormEntregable({ claseId, historial, puntosEnviar, puntosAprobar }: Props) {
  const [valor, setValor] = useState("");
  const [error, setError] = useState("");
  const [verAnteriores, setVerAnteriores] = useState(false);
  const [enviando, empezar] = useTransition();
  const [ultimo, ...anteriores] = historial;
  const puede = puedeEnviar(historial.map((h) => h.estado));

  const enviar = () => {
    setError("");
    const { texto, enlace } = separarEntrega(valor);
    empezar(async () => {
      const r = await enviarEntregable(claseId, texto, enlace);
      if (r.ok) setValor("");
      else setError(r.error.mensaje);
    });
  };

  return (
    <div className="entregable" id="entregable">
      {ultimo && <Envio e={ultimo} />}
      {puede.si && (
        <div className="form-ent">
          <textarea
            aria-label="Tu entregable"
            value={valor}
            maxLength={10000}
            onChange={(ev) => setValor(ev.target.value)}
            placeholder={ultimo ? "Tu entregable corregido: escribe aquí o pega un enlace (https://…)" : "Tu entregable: escribe aquí o pega un enlace (https://…)"}
          />
          <div className="fila">
            <button type="button" className="btn" onClick={enviar} disabled={enviando || !valor.trim()}>
              {enviando ? "Enviando…" : ultimo ? "Enviar corregido →" : "Enviar entregable →"}
            </button>
            <span>
              El equipo lo revisa y te deja el feedback aquí.
              {!ultimo && puntosEnviar > 0 && ` +${puntosEnviar} puntos al enviarlo, +${puntosAprobar} si se aprueba.`}
            </span>
          </div>
          {error && <p className="ent-error" role="alert">{error}</p>}
        </div>
      )}
      {!!anteriores.length && (
        <div className="ent-anteriores">
          <button type="button" className="btn-sec peque" onClick={() => setVerAnteriores((v) => !v)} aria-expanded={verAnteriores}>
            {verAnteriores ? "Ocultar envíos anteriores" : `Ver envíos anteriores (${anteriores.length})`}
          </button>
          {verAnteriores && anteriores.map((e) => <Envio key={e.id} e={e} />)}
        </div>
      )}
    </div>
  );
}

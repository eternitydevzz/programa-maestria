"use client";
// Paso «Tus respuestas» (mejora 5, 1 dic): las 10 preguntas de una en una, como el formulario de GHL guardado (mismos
// textos, orden, opciones con emoji, «n / 10», botón «No, nada» en las que lo tenían). Al terminar, los datos del
// contrato y el DNI (PasoDatos), que guarda todo junto. Las respuestas viven en el navegador hasta ese envío.
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { FilaOnboardingCompleta } from "@/lib/onboarding/estado";
import { AYUDA_ABIERTA, PREGUNTAS_ONBOARDING, type Pregunta } from "@/lib/onboarding/preguntas";
import { PasoDatos } from "./PasoDatos";

type Valor = string | { opciones: string[]; otro: string };
type Props = { datos: FilaOnboardingCompleta | null; nombre: string; whatsapp: string | null; eligePrograma: boolean };

const respondida = (p: Pregunta, v: Valor | undefined): boolean =>
  typeof v === "string" ? v.trim().length > 0 : Boolean(v && (v.opciones.length > 0 || v.otro.trim().length > 0));

export function PasoPreguntas(props: Props) {
  const [i, setI] = useState(0);
  const [r, setR] = useState<Record<string, Valor>>({});
  const total = PREGUNTAS_ONBOARDING.length;

  if (i >= total) {
    return <PasoDatos {...props} respuestas={JSON.stringify(r)} volver={() => setI(total - 1)} />;
  }
  const p = PREGUNTAS_ONBOARDING[i];
  const v = r[p.id];
  const poner = (x: Valor) => setR((a) => ({ ...a, [p.id]: x }));
  const varias = typeof v === "object" ? v : { opciones: [], otro: "" };
  const siguiente = () => setI(i + 1);

  return (
    <div className="antes-form antes-preguntas">
      {i === 0 && (
        <p className="antes-intro">
          <b>Cuéntanos quién eres.</b> 10 preguntas rápidas para conocerte y adaptar la formación a ti. Al terminar, se desbloquea tu acceso al
          programa y al grupo de WhatsApp. No hay respuestas buenas ni malas.
        </p>
      )}
      <div className="antes-progreso" aria-hidden="true"><i style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
      <small className="antes-contador">{i + 1} / {total}</small>
      <h2 className="antes-pregunta" id={`q-${p.id}`}>{p.texto}</h2>
      {p.ayuda && <p className="antes-nota">{p.ayuda}</p>}

      {p.tipo === "opcion" && (
        <div className="antes-opts" role="radiogroup" aria-labelledby={`q-${p.id}`}>
          {p.opciones?.map(([t, e]) => (
            <button key={t} type="button" role="radio" aria-checked={v === t} className={v === t ? "elegida" : undefined}
              onClick={() => { poner(t); siguiente(); }}>
              <span aria-hidden="true">{e}</span> {t}
            </button>
          ))}
        </div>
      )}

      {p.tipo === "varias" && (
        <>
          <div className="antes-opts" role="group" aria-labelledby={`q-${p.id}`}>
            {p.opciones?.map(([t, e]) => {
              const on = varias.opciones.includes(t);
              return (
                <button key={t} type="button" aria-pressed={on} className={on ? "elegida" : undefined}
                  onClick={() => poner({ ...varias, opciones: on ? varias.opciones.filter((x) => x !== t) : [...varias.opciones, t] })}>
                  <span aria-hidden="true">{e}</span> {t}
                </button>
              );
            })}
          </div>
          {p.otro && (
            <label><span><span aria-hidden="true">{p.otro.emoji}</span> {p.otro.texto}</span>
              <input value={varias.otro} maxLength={300} placeholder={p.otro.placeholder} onChange={(e) => poner({ ...varias, otro: e.target.value })} />
            </label>
          )}
        </>
      )}

      {p.tipo === "abierta" && (
        <>
          <p className="antes-nota">{AYUDA_ABIERTA}</p>
          <textarea className="antes-texto" rows={4} maxLength={2000} aria-labelledby={`q-${p.id}`} placeholder={p.placeholder}
            value={typeof v === "string" ? v : ""} onChange={(e) => poner(e.target.value)} />
          {p.saltar && <button type="button" className="btn-sec antes-saltar" onClick={() => { poner(p.saltar!); siguiente(); }}>{p.saltar}</button>}
        </>
      )}

      <div className="antes-botones">
        {i > 0 && <button type="button" className="btn-sec" onClick={() => setI(i - 1)}>Atrás</button>}
        {p.tipo !== "opcion" && (
          <button type="button" className="btn" disabled={!respondida(p, v)} onClick={siguiente}>Siguiente <Icon nombre="derecha" /></button>
        )}
      </div>
    </div>
  );
}

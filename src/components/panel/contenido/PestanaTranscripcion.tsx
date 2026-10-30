"use client";
// Pestaña Transcripción (Fase 3 · entrega 3, maqueta panel-contenido.html): lo normal es Whisper en local
// (scripts/transcribir.mjs, gratis) y pegar el texto. «Transcribir con Bunny» de momento solo enseña su coste
// (Cristian, 30 oct): la llamada y cómo se recoge el resultado se conectan en la Fase C.
import { useState } from "react";
import { costeBunny, formatoDolares, PRECIO_BUNNY_MINUTO } from "@/lib/ia/estimacion";

type Props = { valor: string; duracion: number | null; alCambiar: (v: string) => void; alUsarParaGenerar: () => void };

export function PestanaTranscripcion({ valor, duracion, alCambiar, alUsarParaGenerar }: Props) {
  const [verBunny, setVerBunny] = useState(false);
  const coste = costeBunny(duracion);
  return (
    <div className="ed-campos">
      <div className="fila-botones">
        <button type="button" className="btn-sec peque" aria-expanded={verBunny} onClick={() => setVerBunny((v) => !v)}>
          Transcribir con Bunny{coste !== null && ` · ${formatoDolares(coste)}`}
        </button>
      </div>
      {verBunny && (
        <p className="aviso-ed" role="status">
          {coste !== null
            ? `Cuesta ${formatoDolares(coste)} (${duracion} min × ${formatoDolares(PRECIO_BUNNY_MINUTO)}). Se conecta en la Fase C.`
            : "Pon la duración de la clase en la pestaña Datos para saber cuánto cuesta. Se conecta en la Fase C."}
        </p>
      )}
      <label className="campo-ed">Transcripción
        <textarea rows={16} className="mono-ed" value={valor} onChange={(e) => alCambiar(e.target.value)} />
        <span className="ayuda-ed">
          Lo normal (gratis): en tu ordenador, <code>node scripts/transcribir.mjs &lt;carpeta-con-los-vídeos&gt;</code> y pega aquí el .txt que deja al lado de cada vídeo.
        </span>
      </label>
      <button type="button" className="btn peque" onClick={alUsarParaGenerar}>Guardar y usarla para Generar con IA →</button>
    </div>
  );
}

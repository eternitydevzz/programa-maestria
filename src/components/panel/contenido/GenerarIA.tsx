"use client";
// Pestaña «Generar con IA» (Fase 3 · entrega 3, maqueta panel-contenido.html): elegir bloques → coste estimado →
// generar → «Ahora / Nuevo» por bloque → Aceptar o Regenerar. Se genera con la transcripción GUARDADA. Aceptar lleva el
// bloque al formulario (punto de «sin guardar»; se guarda con «Guardar cambios»); las preguntas para Maestro se guardan
// al aceptar, en borrador, sustituyendo las anteriores de la IA. Sin clave de Anthropic, el simulador (coste 0).
import { useEffect, useState } from "react";
import { generarConIA, guardarFaqIA, leerInfoIA, type InfoIA } from "@/lib/acciones/ia-clase";
import { diferencias, diferenciasTexto, hayCambios, lineasDeBloque } from "@/lib/ia/diferencias";
import { BLOQUES, NOMBRE_BLOQUE, type Bloque, type Generacion, type Propuesta } from "@/lib/ia/esquemas";
import { estimarGeneracion, formatoDolares } from "@/lib/ia/estimacion";
import { Diferencias } from "./Diferencias";

type DeClase = Exclude<Bloque, "faq">;
export type ContenidoActual = { [K in DeClase]: Generacion[K] | null };

type Props = {
  claseId: string;
  actual: ContenidoActual;
  transcripcionSinGuardar: boolean;
  recarga: number;                                  // cambia al guardar: vuelve a leer la transcripción guardada
  alAceptar: (bloque: DeClase, valor: Generacion[DeClase]) => void;
};

export function GenerarIA({ claseId, actual, transcripcionSinGuardar, recarga, alAceptar }: Props) {
  const [info, setInfo] = useState<InfoIA | null>(null);
  const [elegidos, setElegidos] = useState<Bloque[]>([...BLOQUES]);
  const [propuesta, setPropuesta] = useState<Propuesta>({});
  const [generando, setGenerando] = useState<Bloque[] | null>(null);
  const [aviso, setAviso] = useState("");
  const [hecho, setHecho] = useState("");         // «Resumen aceptado…» / «3 preguntas guardadas…»
  const [ultimo, setUltimo] = useState<{ modelo: string; coste: number } | null>(null);

  useEffect(() => {
    let vivo = true;
    leerInfoIA(claseId).then((r) => vivo && (r.ok ? setInfo(r.datos) : setAviso(r.error.mensaje)))
      .catch(() => vivo && setAviso("Sin conexión. Revisa tu internet y recarga la página."));
    return () => { vivo = false; };
  }, [claseId, recarga]);

  if (!info) return <p className="ayuda-ed">{aviso || "Preparando Generar con IA…"}</p>;

  const sinTranscripcion = info.caracteres === 0;
  const bloqueado = transcripcionSinGuardar || sinTranscripcion || generando !== null;
  const estimado = elegidos.length ? estimarGeneracion(info.modelo, info.caracteres, elegidos) : null;
  const cambiar = (b: Bloque) => setElegidos((e) => (e.includes(b) ? e.filter((x) => x !== b) : BLOQUES.filter((x) => x === b || e.includes(x))));

  const generar = async (bloques: Bloque[]) => {
    setGenerando(bloques); setAviso(""); setHecho("");
    try {
      const r = await generarConIA(claseId, bloques);
      if (!r.ok) return setAviso(r.error.mensaje);
      setPropuesta((p) => ({ ...p, ...r.datos.propuesta }));
      setUltimo({ modelo: r.datos.modelo, coste: r.datos.coste });
      if (r.datos.gastoClase !== null) setInfo((i) => (i ? { ...i, gastoClase: r.datos.gastoClase } : i));
    } catch {
      setAviso("Sin conexión. Revisa tu internet y prueba de nuevo.");
    } finally {
      setGenerando(null);
    }
  };

  const quitar = (b: Bloque) => setPropuesta((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== b)) as Propuesta);
  const aceptar = async (b: Bloque) => {
    setAviso(""); setHecho("");
    if (b === "faq") {
      const r = await guardarFaqIA(claseId, propuesta.faq ?? []).catch(() => null);
      if (!r?.ok) return setAviso(r?.error.mensaje ?? "Sin conexión. Revisa tu internet y prueba de nuevo.");
      setHecho(`${r.datos.n} preguntas guardadas en borrador para Maestro (sustituyen las anteriores de la IA).`);
    } else {
      alAceptar(b, propuesta[b] as Generacion[DeClase]);
      setHecho(`${NOMBRE_BLOQUE[b]} aceptado: queda en su pestaña. Guárdalo con «Guardar cambios».`);
    }
    quitar(b);
  };

  const propuestos = BLOQUES.filter((b) => propuesta[b] !== undefined);

  return (
    <div className="generar">
      <div className="chips" role="group" aria-label="Bloques que se generan">
        {BLOQUES.map((b) => (
          <button key={b} type="button" className="chip" aria-pressed={elegidos.includes(b)} onClick={() => cambiar(b)}>{NOMBRE_BLOQUE[b]}</button>
        ))}
      </div>

      {transcripcionSinGuardar && <p className="aviso-ed" role="alert">Tienes la transcripción sin guardar: guárdala antes de generar (se genera con la guardada).</p>}
      {!transcripcionSinGuardar && sinTranscripcion && <p className="aviso-ed">Esta clase no tiene transcripción. Pégala en la pestaña Transcripción y guárdala.</p>}

      <div className="fila-botones">
        <button type="button" className="btn peque" disabled={bloqueado || !elegidos.length} onClick={() => generar(elegidos)}>
          {generando ? "Generando…" : `Generar ${elegidos.length} ${elegidos.length === 1 ? "bloque" : "bloques"} →`}
        </button>
        <span className="ayuda-ed">
          {info.modelo === "simulador"
            ? "Simulador (sin clave de Anthropic): contenido de ejemplo, coste $0."
            : `Coste estimado: ${formatoDolares(estimado?.coste ?? 0)} con ${info.modelo} (aproximado: 4 letras ≈ 1 token).`}
        </span>
      </div>

      {(ultimo || info.gastoClase !== null) && (
        <p className="ayuda-ed">
          {ultimo && <>Última generación: {ultimo.modelo} · {formatoDolares(ultimo.coste)}. </>}
          {info.gastoClase !== null && <>Gastado en IA en esta clase: {formatoDolares(info.gastoClase)}.</>}
        </p>
      )}
      {aviso && <p className="aviso-ed" role="alert">{aviso}</p>}
      {hecho && <p className="ayuda-ed" role="status">{hecho}</p>}

      {propuestos.map((b) => {
        const nuevo = propuesta[b];
        const trozos = b === "resumen" || b === "tu_tarea"
          ? diferenciasTexto(actual[b] ?? "", (nuevo as string) ?? "")
          : diferencias(b === "faq" ? [] : lineasDeBloque(b, actual[b]), lineasDeBloque(b, nuevo));
        const regenerando = generando?.includes(b) ?? false;
        return (
          <div key={b} className="bloque-g">
            <header>
              <span className="fila-botones">
                <b>{NOMBRE_BLOQUE[b]}</b>
                {!hayCambios(trozos) && <span className="tipo gris">Sin cambios</span>}
              </span>
              <span className="fila-botones">
                <button type="button" className="btn-sec peque" disabled={bloqueado} onClick={() => generar([b])}>{regenerando ? "Generando…" : "Regenerar"}</button>
                <button type="button" className="btn-sec peque" disabled={generando !== null} onClick={() => quitar(b)}>Descartar</button>
                <button type="button" className="btn peque" disabled={generando !== null} onClick={() => aceptar(b)}>Aceptar</button>
              </span>
            </header>
            {b === "faq" && <span className="ayuda-ed">Van en borrador a las respuestas de Maestro y sustituyen las que generó antes la IA para esta clase.</span>}
            <Diferencias trozos={trozos} modo={b === "resumen" || b === "tu_tarea" ? "texto" : "lineas"} />
          </div>
        );
      })}
    </div>
  );
}

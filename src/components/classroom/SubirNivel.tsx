"use client";
// «Subir de nivel» del Classroom (Cristian, 2 nov): popup con el nivel, los puntos, cuánto falta para el siguiente y los
// tests que tiene a mano. El test se hace aquí mismo: 10 preguntas de 4 respuestas, se aprueba con el 80 %. Corrige la
// base de datos (las respuestas correctas no llegan al navegador); al aprobar suma los puntos y la página se recarga.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { Modal } from "@/components/ui/Modal";
import { Insignia } from "@/components/niveles/Insignia";
import type { ClaveInsignia } from "@/lib/niveles/insignias";
import { empezarTest, enviarTest, misTests, type Correccion, type TestLista, type TestParaHacer } from "@/lib/acciones/tests";

// nombre: siempre con nombre (por debajo de 300 puntos, «Curioso» / «Curiosa»: el nivel de entrada; Cristian, 2 nov)
export type NivelResumen = { clave: ClaveInsignia; nombre: string; puntos: number; siguiente: string | null; siguientePuntos: number | null; faltan: number } | null;

export function SubirNivel({ nivel }: { nivel: NivelResumen }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [tests, setTests] = useState<TestLista[] | null>(null);
  const [test, setTest] = useState<TestParaHacer | null>(null);
  const [resp, setResp] = useState<(number | null)[]>([]);
  const [nota, setNota] = useState<Correccion | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();

  const cargar = () => empezar(async () => {
    const r = await misTests();
    if (!r.ok) return setAviso(r.error.mensaje);
    setTests(r.datos);
  });
  const abrir = () => { setAbierto(true); setTest(null); setNota(null); setAviso(""); cargar(); };
  const hacer = (id: string) => empezar(async () => {
    setAviso("");
    const r = await empezarTest(id);
    if (!r.ok) return setAviso(r.error.mensaje);
    setTest(r.datos);
    setResp(r.datos.preguntas.map(() => null));
    setNota(null);
  });
  const corregir = () => test && empezar(async () => {
    const r = await enviarTest(test.id, resp as number[]);
    if (!r.ok) return setAviso(r.error.mensaje);
    setNota(r.datos);
    if (r.datos.puntos > 0) router.refresh();   // el nivel y los puntos nuevos
  });
  const volver = () => { setTest(null); setNota(null); setAviso(""); cargar(); };
  const pct = nivel?.siguientePuntos ? Math.min(100, Math.round((nivel.puntos / nivel.siguientePuntos) * 100)) : 100;

  return (
    <>
      <button type="button" className="btn blanco subir-nivel" onClick={abrir}><Icon nombre="trofeo" /> Subir de nivel</button>
      {/* En <body>: dentro de la tarjeta azul heredaba su texto blanco y su estilo de etiquetas */}
      {abierto && createPortal(<Modal abierto onCerrar={() => setAbierto(false)} etiquetadoPor="subir-nivel">
        <div className="editor-mod nivel-pop">
          {!test && (
            <>
              <div className="nivel-cab">
                {nivel && <Insignia clave={nivel.clave} tam={64} />}
                <div><span className="mono">Tu nivel</span><h2 id="subir-nivel">{nivel ? `Nivel ${nivel.nombre}` : "Equipo"}</h2></div>
              </div>
              {nivel && (
                <div className="nivel-cifras">
                  <p><b>{nivel.puntos}</b> puntos{nivel.siguiente ? <> · te faltan <b>{nivel.faltan}</b> para <b>{nivel.siguiente}</b></> : " · nivel máximo"}</p>
                  <BarraProgreso valor={pct} etiqueta="Progreso hacia el siguiente nivel" />
                </div>
              )}
              <p className="ayuda">Sumas puntos con cada clase, módulo, entregable, directo y test. Aprueba un test con 8 de 10 para sumar; el test de nivel te sube al instante.</p>
              <span className="mono">Tests</span>
              {tests === null ? <p className="ayuda">Cargando…</p> : tests.length === 0 ? (
                <p className="ayuda">Todavía no tienes tests disponibles. Te avisaremos cuando salgan.</p>
              ) : (
                <ul className="lista-tests">
                  {tests.map((t) => (
                    <li key={t.id} className={t.tipo === "nivel" ? "de-nivel" : ""}>
                      <div>
                        <b>{t.titulo}</b>
                        <small>{t.tipo === "nivel" ? "Test de nivel · te sube al instante" : `${t.modulo} · ${t.preguntas} preguntas`}{t.borrador ? " · borrador (solo el equipo)" : ""}</small>
                      </div>
                      {t.aprobado ? <span className="tipo verde">Aprobado</span> : <span className="tipo">+{t.puntos} pts</span>}
                      <button type="button" className={t.aprobado ? "btn-sec" : "btn"} disabled={ocupado} onClick={() => hacer(t.id)}>{t.aprobado ? "Repetir" : "Hacer test"}</button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {test && !nota && (
            <form onSubmit={(e) => { e.preventDefault(); corregir(); }} className="test">
              <span className="mono">{test.titulo}</span>
              <h2 id="subir-nivel">Responde las {test.preguntas.length} preguntas</h2>
              <ol>
                {test.preguntas.map((q, i) => (
                  <li key={i}>
                    <p>{q.p}</p>
                    <div className="opciones">
                      {q.o.map((o, j) => (
                        <label key={j} className={resp[i] === j ? "si" : ""}>
                          <input type="radio" name={`p${i}`} checked={resp[i] === j} onChange={() => setResp((r) => r.map((x, k) => (k === i ? j : x)))} />
                          <span>{o}</span>
                        </label>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="pie-editor">
                <button type="button" className="btn-sec" onClick={volver}><Icon nombre="izquierda" /> Volver</button>
                <button type="submit" className="btn" disabled={ocupado || resp.some((x) => x === null)}>{ocupado ? "Corrigiendo…" : `Corregir (${resp.filter((x) => x !== null).length}/${resp.length})`}</button>
              </div>
            </form>
          )}

          {test && nota && (
            <div className="resultado">
              <span className="mono">{test.titulo}</span>
              <h2 id="subir-nivel">{nota.aprobado ? "¡Aprobado!" : "Casi: necesitas 8 de 10"}</h2>
              <p className="nota"><b>{nota.aciertos}</b> de {nota.total}</p>
              {nota.puntos > 0 && <p className="ganados">+{nota.puntos} puntos</p>}
              {nota.aprobado && nota.ya_aprobado && <p className="ayuda">Ya lo tenías aprobado: esta vez no suma puntos.</p>}
              {nota.falladas.length > 0 && <p className="ayuda">Fallaste {nota.falladas.length === 1 ? "la pregunta" : "las preguntas"} {nota.falladas.join(", ")}. Repasa esas clases y vuelve a intentarlo.</p>}
              <div className="pie-editor">
                <button type="button" className="btn-sec" onClick={volver}>Ver mis tests</button>
                {!nota.aprobado && <button type="button" className="btn" onClick={() => hacer(test.id)}>Repetir el test</button>}
              </div>
            </div>
          )}
          {aviso && <p className="login-error" role="alert">{aviso}</p>}
        </div>
      </Modal>, document.body)}
    </>
  );
}

"use client";
// «Subir de nivel» del Classroom (Cristian, 2 nov): popup con el nivel, los puntos, cuánto falta para el siguiente y los
// tests que tiene a mano. El test se hace aquí mismo: 10 preguntas de 4 respuestas, se aprueba con el 80 %. Corrige la
// base de datos (las respuestas correctas no llegan al navegador); al aprobar suma los puntos y la página se recarga.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { Modal } from "@/components/ui/Modal";
import { Insignia } from "@/components/niveles/Insignia";
import type { ClaveInsignia } from "@/lib/niveles/insignias";
import type { ReglasPuntos } from "@/lib/ranking";
import { empezarTest, enviarTest, misTests, type Correccion, type TestLista, type TestParaHacer } from "@/lib/acciones/tests";

// nombre: siempre con nombre (por debajo de 300 puntos, «Curioso» / «Curiosa»: el nivel de entrada; Cristian, 2 nov)
export type NivelResumen = { clave: ClaveInsignia; nombre: string; puntos: number; siguiente: string | null; siguientePuntos: number | null; faltan: number } | null;

// Lo que necesita el popup para enseñar cómo ganar puntos (Cristian, 2 nov): los puntos de cada acción (ajustes), la
// clase por la que seguir y si es del Club (sin entregables ni directos)
export type FormasDeGanar = { reglas: ReglasPuntos; continuar: string | null; club: boolean };

export function SubirNivel({ nivel, formas }: { nivel: NivelResumen; formas: FormasDeGanar }) {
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
              <span className="mono">Formas de ganar puntos</span>
              <ul className="formas">
                {!!formas.reglas.clase && (
                  <li><span className="ico"><Icon nombre="play" /></span>
                    <div><b>Gana {formas.reglas.clase} puntos viendo un episodio</b>{!!formas.reglas.modulo && <small>y {formas.reglas.modulo} más al terminar un módulo</small>}</div>
                    {formas.continuar && <Link className="btn" href={formas.continuar} onClick={() => setAbierto(false)}>Continuar viendo</Link>}</li>
                )}
                {!!formas.reglas.comentario && (
                  <li><span className="ico"><Icon nombre="comunidad" /></span>
                    <div><b>Gana {formas.reglas.comentario} puntos comentando</b><small>En la comunidad</small></div>
                    <Link className="btn-sec" href="/comunidad" onClick={() => setAbierto(false)}>Comentar</Link></li>
                )}
                {!formas.club && !!formas.reglas.entregable_enviado && (
                  <li><span className="ico"><Icon nombre="enviar" /></span>
                    <div><b>Gana {formas.reglas.entregable_enviado} puntos enviando un entregable</b>{!!formas.reglas.entregable_aprobado && <small>y {formas.reglas.entregable_aprobado} más si lo aprueban</small>}</div>
                    {formas.continuar && <Link className="btn-sec" href={formas.continuar} onClick={() => setAbierto(false)}>Hacer la tarea</Link>}</li>
                )}
                {!formas.club && !!formas.reglas.directo && (
                  <li><span className="ico"><Icon nombre="video" /></span>
                    <div><b>Gana {formas.reglas.directo} puntos entrando a un directo</b><small>Lunes, miércoles y viernes</small></div>
                    <Link className="btn-sec" href="/calendario" onClick={() => setAbierto(false)}>Ver directos</Link></li>
                )}
                {tests === null ? <li className="cargando-tests"><small>Cargando tests…</small></li> : [...tests].sort((a, b) => Number(a.tipo === "nivel") - Number(b.tipo === "nivel")).map((t) => (   // el de nivel, el último (Cristian, 2 nov)
                  
                  <li key={t.id} className={t.tipo === "nivel" ? "de-nivel" : ""}><span className="ico"><Icon nombre={t.tipo === "nivel" ? "trofeo" : "check"} /></span>
                    <div>
                      <b>{t.aprobado ? `${t.titulo}: aprobado` : t.tipo === "nivel" ? `Sube al instante aprobando «${t.titulo}»` : `Gana ${t.puntos} puntos aprobando el test de ${t.modulo}`}</b>
                      <small>{t.preguntas} preguntas · aprueba con 8 de 10{t.borrador ? " · borrador (solo el equipo)" : ""}</small>
                    </div>
                    <button type="button" className={t.aprobado ? "btn-sec" : "btn"} disabled={ocupado} onClick={() => hacer(t.id)}>{t.aprobado ? "Repetir" : "Hacer test"}</button></li>
                ))}
              </ul>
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

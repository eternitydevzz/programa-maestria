"use client";
// «Subir de nivel» del Classroom (Cristian, 2 nov): popup con el nivel, los puntos, cuánto falta para el siguiente y los
// tests que tiene a mano. El test se hace aquí mismo: 10 preguntas de 4 respuestas, se aprueba con el 80 %. Corrige la
// base de datos (las respuestas correctas no llegan al navegador); al aprobar suma los puntos y la página se recarga.
// Con los sonidos de la Biblioteca al elegir, al aprobar y al suspender, y su botón de silenciar (Cristian, 3 nov).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { useVeSeccion } from "@/components/Shell";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { Modal } from "@/components/ui/Modal";
import { Insignia } from "@/components/niveles/Insignia";
import type { ClaveInsignia } from "@/lib/niveles/insignias";
import type { ReglasPuntos } from "@/lib/ranking";
import { empezarTest, enviarTest, misTests, type Correccion, type TestLista, type TestParaHacer } from "@/lib/acciones/tests";
import { alternarSilencio, estaSilenciado, prepararSonidos, sonido } from "@/lib/sonidos";

// nombre: siempre con nombre (por debajo de 300 puntos, «Curioso» / «Curiosa»: el nivel de entrada; Cristian, 2 nov)
export type NivelResumen = { clave: ClaveInsignia; nombre: string; puntos: number; siguiente: string | null; siguientePuntos: number | null; faltan: number } | null;

// Lo que necesita el popup para enseñar cómo ganar puntos (Cristian, 2 nov): los puntos de cada acción (ajustes), la
// clase por la que seguir y si es del Club (sin entregables ni directos)
export type FormasDeGanar = { reglas: ReglasPuntos; continuar: string | null; club: boolean };

// className y children cambian el botón que abre el popup (Inicio lo abre también desde «Tu misión de hoy»)
export function SubirNivel({ nivel, formas, className = "btn blanco subir-nivel", children }: { nivel: NivelResumen; formas: FormasDeGanar; className?: string; children?: ReactNode }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [tests, setTests] = useState<TestLista[] | null>(null);
  const [test, setTest] = useState<TestParaHacer | null>(null);
  const [resp, setResp] = useState<(number | null)[]>([]);
  const [paso, setPaso] = useState(0);   // la pregunta que se ve (una cada vez; Cristian, 2 nov)
  const [nota, setNota] = useState<Correccion | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const [mudo, setMudo] = useState(false);
  // Sin enlaces a secciones ocultas (engranaje del menú): llevarían a «no existe»
  const veComunidad = useVeSeccion("comunidad");
  const veCalendario = useVeSeccion("calendario");
  useEffect(() => { prepararSonidos(); }, []);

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
    setPaso(0);
    setNota(null);
    setMudo(estaSilenciado());
  });
  const corregir = () => test && empezar(async () => {
    const r = await enviarTest(test.id, resp as number[]);
    if (!r.ok) return setAviso(r.error.mensaje);
    if (r.datos.aprobado) sonido.aprobar(); else sonido.suspender();
    setNota(r.datos);
    if (r.datos.puntos > 0) router.refresh();   // el nivel y los puntos nuevos
  });
  const volver = () => { setTest(null); setNota(null); setAviso(""); cargar(); };
  const pct = nivel?.siguientePuntos ? Math.min(100, Math.round((nivel.puntos / nivel.siguientePuntos) * 100)) : 100;

  return (
    <>
      <button type="button" className={className} onClick={abrir}>{children ?? <><Icon nombre="trofeo" /> Subir de nivel</>}</button>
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
                {(!!formas.reglas.comentario || !!formas.reglas.publicacion) && veComunidad && (
                  <li><span className="ico"><Icon nombre="comunidad" /></span>
                    <div><b>Gana puntos en la comunidad</b><small>{[
                      formas.reglas.publicacion ? `${formas.reglas.publicacion} por publicar (hasta 3 al día)` : null,
                      formas.reglas.comentario ? `${formas.reglas.comentario} por comentar (hasta 5 al día)` : null,
                    ].filter(Boolean).join(" · ")}</small></div>
                    <Link className="btn-sec" href="/comunidad" onClick={() => setAbierto(false)}>Ir a la comunidad</Link></li>
                )}
                {!formas.club && !!formas.reglas.entregable_enviado && (
                  <li><span className="ico"><Icon nombre="enviar" /></span>
                    <div><b>Gana {formas.reglas.entregable_enviado} puntos enviando un entregable</b>{!!formas.reglas.entregable_aprobado && <small>y {formas.reglas.entregable_aprobado} más si lo aprueban</small>}</div>
                    {formas.continuar && <Link className="btn-sec" href={formas.continuar} onClick={() => setAbierto(false)}>Hacer la tarea</Link>}</li>
                )}
                {!formas.club && !!formas.reglas.directo && veCalendario && (
                  <li><span className="ico"><Icon nombre="video" /></span>
                    <div><b>Gana {formas.reglas.directo} puntos entrando a un directo</b><small>Lunes, miércoles y viernes</small></div>
                    <Link className="btn-sec" href="/calendario" onClick={() => setAbierto(false)}>Ver directos</Link></li>
                )}
                {tests === null ? <li className="cargando-tests"><small>Cargando tests…</small></li> : [...tests].sort((a, b) => Number(a.tipo === "nivel") - Number(b.tipo === "nivel")).map((t) => (   // el de nivel, el último (Cristian, 2 nov)
                  
                  <li key={t.id} className={t.tipo === "nivel" ? "de-nivel" : ""}><span className="ico"><Icon nombre={t.tipo === "nivel" ? "trofeo" : "check"} /></span>
                    <div>
                      <b>{t.aprobado ? `${t.titulo}: aprobado` : t.tipo === "nivel" ? `Sube al instante aprobando «${t.titulo}»` : `Gana ${t.puntos} puntos aprobando el ${t.titulo.replace(/^Test\b/, "test")}`}</b>
                      <small>{t.preguntas} preguntas · aprueba con 8 de 10{t.borrador ? " · borrador (solo el equipo)" : ""}</small>
                    </div>
                    <button type="button" className={t.aprobado ? "btn-sec" : "btn"} disabled={ocupado} onClick={() => hacer(t.id)}>{t.aprobado ? "Repetir" : "Hacer test"}</button></li>
                ))}
              </ul>
            </>
          )}

          {test && !nota && (() => {
            const total = test.preguntas.length;
            const q = test.preguntas[paso];
            const ultima = paso === total - 1;
            const elegir = (j: number) => {
              sonido.elegir();
              setResp((r) => r.map((x, k) => (k === paso ? j : x)));
              if (!ultima) setTimeout(() => setPaso((n) => Math.min(n + 1, total - 1)), 350);   // pasa sola a la siguiente
            };
            return (
              <div className="test">
                <div className="test-cab">
                  <span className="mono">{test.titulo}</span>
                  <span className="contador">Pregunta {paso + 1} de {total}</span>
                  <button type="button" className="sonido-test" aria-pressed={mudo} aria-label={mudo ? "Activar sonido" : "Silenciar sonido"} title={mudo ? "Activar sonido" : "Silenciar sonido"} onClick={() => setMudo(alternarSilencio())}>
                    <Icon nombre={mudo ? "silencio" : "volumen"} />
                  </button>
                </div>
                <BarraProgreso valor={((paso + (resp[paso] !== null ? 1 : 0)) / total) * 100} etiqueta="Progreso del test" />
                <h2 id="subir-nivel" key={paso} className="pregunta">{q.p}</h2>
                <div className="opciones" role="radiogroup" aria-labelledby="subir-nivel">
                  {q.o.map((o, j) => (
                    <button key={`${paso}-${j}`} type="button" role="radio" aria-checked={resp[paso] === j} className={resp[paso] === j ? "si" : ""} onClick={() => elegir(j)}>
                      <span className="letra">{"ABCD"[j]}</span><span>{o}</span>
                    </button>
                  ))}
                </div>
                <div className="pie-editor">
                  {paso === 0
                    ? <button type="button" className="btn-sec" onClick={volver}><Icon nombre="izquierda" /> Salir</button>
                    : <button type="button" className="btn-sec" onClick={() => setPaso(paso - 1)}><Icon nombre="izquierda" /> Anterior</button>}
                  {ultima
                    ? <button type="button" className="btn" disabled={ocupado || resp.some((x) => x === null)} onClick={corregir}>{ocupado ? "Corrigiendo…" : "Corregir"}</button>
                    : <button type="button" className="btn-sec" disabled={resp[paso] === null} onClick={() => setPaso(paso + 1)}>Siguiente <Icon nombre="derecha" /></button>}
                </div>
              </div>
            );
          })()}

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

"use client";
// Hacer un test o examen (sacado de SubirNivel el 27 nov para usarlo también al final de cada módulo): una pregunta cada
// vez, letras A-D, pasa sola a la siguiente, «Anterior», sonidos con su botón de silenciar. Preguntas y respuestas van en
// orden distinto en cada intento (barajar.ts) y se corrigen en el original. Al terminar: la nota y, de cada fallada, la
// respuesta correcta (su texto: las letras cambian de un intento a otro) y por qué (Jose: «la correcta y por qué»).
import { useCallback, useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { ConfetiSiAprueba } from "./Confeti";
import { BarraProgreso } from "@/components/ui/BarraProgreso";
import { empezarTest, enviarTest, type Correccion, type TestParaHacer } from "@/lib/acciones/tests";
import { barajarTest, respuestasOriginales, type TestBarajado } from "@/lib/tests/barajar";
import { alternarSilencio, estaSilenciado, prepararSonidos, sonido } from "@/lib/sonidos";

type Props = { testId: string; idTitulo: string; onSalir: () => void; onTerminar?: (c: Correccion) => void; textoSalir?: string };

export function HacerTest({ testId, idTitulo, onSalir, onTerminar, textoSalir = "Ver mis tests" }: Props) {
  const [original, setOriginal] = useState<TestParaHacer | null>(null);
  const [test, setTest] = useState<TestBarajado | null>(null);
  const [resp, setResp] = useState<(number | null)[]>([]);
  const [paso, setPaso] = useState(0);
  const [nota, setNota] = useState<Correccion | null>(null);
  const [aviso, setAviso] = useState("");
  const [mudo, setMudo] = useState(false);
  const [ocupado, empezar] = useTransition();

  const cargar = useCallback(() => empezar(async () => {
    setAviso("");
    const r = await empezarTest(testId);
    if (!r.ok) return setAviso(r.error.mensaje);
    const b = barajarTest(r.datos, Date.now() % 2_147_483_647);
    setOriginal(r.datos);
    setTest(b);
    setResp(b.preguntas.map(() => null));
    setPaso(0);
    setNota(null);
    setMudo(estaSilenciado());
  }), [testId]);
  useEffect(() => { prepararSonidos(); cargar(); }, [cargar]);

  const corregir = () => test && empezar(async () => {
    const r = await enviarTest(test.id, respuestasOriginales(test, resp as number[]));
    if (!r.ok) return setAviso(r.error.mensaje);
    if (r.datos.aprobado) sonido.aprobar(); else sonido.suspender();
    setNota(r.datos);
    onTerminar?.(r.datos);
  });

  if (!test) return <>{aviso ? <p className="login-error" role="alert">{aviso}</p> : <p className="cargando">Preparando el examen…</p>}</>;

  if (nota) {
    return (
      <div className="resultado">
        <ConfetiSiAprueba aprobado={nota.aprobado} />
        <span className="mono">{test.titulo}</span>
        <h2 id={idTitulo}>{nota.aprobado ? "¡Aprobado!" : `Casi: necesitas ${Math.ceil(nota.total * 0.8)} de ${nota.total}`}</h2>
        <p className="nota"><b>{nota.aciertos}</b> de {nota.total}</p>
        {nota.puntos > 0 && <p className="ganados">+{nota.puntos} puntos</p>}
        {nota.aprobado && nota.ya_aprobado && <p className="ayuda">Ya lo tenías aprobado: esta vez no suma puntos.</p>}
        {(nota.revision ?? []).length > 0 && original && (
          <ol className="revision-test" aria-label="Lo que fallaste">
            {nota.revision.map((f) => {
              const q = original.preguntas[f.i - 1];
              return (
                <li key={f.i}>
                  <b>{q?.p}</b>
                  <span className="correcta-test"><Icon nombre="check" /> La correcta: «{q?.o[f.correcta]}»</span>
                  {f.explicacion && <span className="porque-test">{f.explicacion}</span>}
                </li>
              );
            })}
          </ol>
        )}
        <div className="pie-editor">
          <button type="button" className="btn-sec" onClick={onSalir}>{textoSalir}</button>
          {!nota.aprobado && <button type="button" className="btn" disabled={ocupado} onClick={cargar}>Repetir el test</button>}
        </div>
        {aviso && <p className="login-error" role="alert">{aviso}</p>}
      </div>
    );
  }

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
      <h2 id={idTitulo} key={paso} className="pregunta">{q.p}</h2>
      <div className="opciones" role="radiogroup" aria-labelledby={idTitulo}>
        {q.o.map((o, j) => (
          <button key={`${paso}-${j}`} type="button" role="radio" aria-checked={resp[paso] === j} className={resp[paso] === j ? "si" : ""} onClick={() => elegir(j)}>
            <span className="letra">{"ABCD"[j]}</span><span>{o}</span>
          </button>
        ))}
      </div>
      <div className="pie-editor">
        {paso === 0
          ? <button type="button" className="btn-sec" onClick={onSalir}><Icon nombre="izquierda" /> Salir</button>
          : <button type="button" className="btn-sec" onClick={() => setPaso(paso - 1)}><Icon nombre="izquierda" /> Anterior</button>}
        {ultima
          ? <button type="button" className="btn" disabled={ocupado || resp.some((x) => x === null)} onClick={corregir}>{ocupado ? "Corrigiendo…" : "Corregir"}</button>
          : <button type="button" className="btn-sec" disabled={resp[paso] === null} onClick={() => setPaso(paso + 1)}>Siguiente <Icon nombre="derecha" /></button>}
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
    </div>
  );
}

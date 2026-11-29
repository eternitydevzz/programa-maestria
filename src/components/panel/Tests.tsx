"use client";
// Panel → Tests (Cristian, 3 nov): lista de tests y su editor. Un test es de un módulo (suma puntos una vez) o de un
// nivel (sube al instante). Cada pregunta lleva 4 respuestas y se marca la correcta; se aprueba con el 80 %.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { borrarTest, guardarTest } from "@/lib/acciones/tests-panel";
import { NIVELES_TEST, preguntaVacia, type TestEditor } from "@/lib/tests/esquema";

type Pregunta = TestEditor["preguntas"][number];
export type TestPanel = { id: string; titulo: string; modulo_id: string | null; nivel: string | null; preguntas: Pregunta[]; estado: string; actualizado_en: string };
type Props = { lista: TestPanel[]; modulos: { id: string; titulo: string }[] };

const NOMBRE_NIVEL: Record<string, string> = { aprendiz: "Aprendiz", explorador: "Explorador", mago: "Mago", maestro: "Maestro", gran_maestro: "Gran Maestro" };
const nuevo = (): TestEditor => ({ id: null, titulo: "", destino: { nivel: "aprendiz" }, preguntas: Array.from({ length: 10 }, preguntaVacia), publicado: false });
const deFila = (t: TestPanel): TestEditor => ({
  id: t.id, titulo: t.titulo, destino: t.modulo_id ? { modulo: t.modulo_id } : { nivel: t.nivel as (typeof NIVELES_TEST)[number] },
  preguntas: t.preguntas.map((p) => ({ p: p.p, o: [...p.o], c: p.c, e: p.e ?? "" })), publicado: t.estado === "publicada",
});

export function Tests({ lista, modulos }: Props) {
  const router = useRouter();
  const [editando, setEditando] = useState<TestEditor | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const nombreDe = (t: TestPanel) => (t.modulo_id ? `Módulo · ${modulos.find((m) => m.id === t.modulo_id)?.titulo ?? "—"}` : `Nivel · ${NOMBRE_NIVEL[t.nivel ?? ""] ?? t.nivel}`);

  const borrar = (t: TestPanel) => window.confirm(`¿Borrar «${t.titulo}»? Se borran también los intentos de los alumnos.`) && empezar(async () => {
    const r = await borrarTest(t.id);
    setAviso(r.ok ? "Test borrado." : r.error.mensaje);
    if (r.ok) router.refresh();
  });

  if (editando) return <Editor inicial={editando} modulos={modulos} alCerrar={(msg) => { setEditando(null); setAviso(msg ?? ""); router.refresh(); }} />;
  return (
    <>
      <div className="fila-botones"><button type="button" className="btn" onClick={() => { setAviso(""); setEditando(nuevo()); }}>Nuevo test</button></div>
      {lista.length ? (
        <div className="envoltura-tabla glass">
          <table className="tabla">
            <thead><tr><th>Test</th><th className="oc">Para</th><th>Preguntas</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {lista.map((t) => (
                <tr key={t.id}>
                  <td><b>{t.titulo}</b></td>
                  <td className="oc">{nombreDe(t)}</td>
                  <td>{t.preguntas.length}</td>
                  <td><span className={`tipo ${t.estado === "publicada" ? "verde" : "gris"}`}>{t.estado === "publicada" ? "Publicado" : "Borrador"}</span></td>
                  <td className="acciones-tabla">
                    <button type="button" className="btn-sec peque" onClick={() => { setAviso(""); setEditando(deFila(t)); }}>Editar</button>
                    <button type="button" className="btn-sec peque" disabled={ocupado} onClick={() => borrar(t)}>Borrar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="panel-vacio">Todavía no hay tests.</p>}
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </>
  );
}

function Editor({ inicial, modulos, alCerrar }: { inicial: TestEditor; modulos: Props["modulos"]; alCerrar: (aviso?: string) => void }) {
  const [t, setT] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const destino = "modulo" in t.destino ? `m:${t.destino.modulo}` : `n:${t.destino.nivel}`;
  const ponerPregunta = (i: number, cambio: Partial<Pregunta>) => setT((x) => ({ ...x, preguntas: x.preguntas.map((p, k) => (k === i ? { ...p, ...cambio } : p)) }));
  const guardar = () => empezar(async () => {
    setAviso("");
    const r = await guardarTest(t);
    if (!r.ok) return setAviso(r.error.mensaje);
    alCerrar(t.publicado ? "Test guardado y publicado." : "Test guardado en borrador.");
  });

  return (
    <section className="t glass editor-test">
      <span className="mono">{t.id ? "Editar test" : "Nuevo test"}</span>
      <label className="campo">Título<input value={t.titulo} maxLength={120} placeholder="Test de nivel: de Aprendiz a Explorador" onChange={(e) => setT({ ...t, titulo: e.target.value })} /></label>
      <label className="campo">Para
        <select value={destino} onChange={(e) => { const [k, v] = [e.target.value.slice(0, 1), e.target.value.slice(2)]; setT({ ...t, destino: k === "m" ? { modulo: v } : { nivel: v as (typeof NIVELES_TEST)[number] } }); }}>
          <optgroup label="Nivel (sube al instante)">{NIVELES_TEST.map((n) => <option key={n} value={`n:${n}`}>Subir a {NOMBRE_NIVEL[n]}</option>)}</optgroup>
          <optgroup label="Módulo (suma puntos una vez)">{modulos.map((m) => <option key={m.id} value={`m:${m.id}`}>{m.titulo}</option>)}</optgroup>
        </select>
      </label>
      <ol className="preguntas-test">
        {t.preguntas.map((p, i) => (
          <li key={i} className="pregunta-test">
            <div className="pt-cab"><b>Pregunta {i + 1}</b>{t.preguntas.length > 1 && <button type="button" className="enlace-azul" onClick={() => setT({ ...t, preguntas: t.preguntas.filter((_, k) => k !== i) })}>Quitar</button>}</div>
            <textarea rows={2} value={p.p} maxLength={300} placeholder="Escribe la pregunta" aria-label={`Pregunta ${i + 1}`} onChange={(e) => ponerPregunta(i, { p: e.target.value })} />
            {p.o.map((o, j) => (
              <label key={j} className={`respuesta-test${p.c === j ? " correcta" : ""}`}>
                <input type="radio" name={`correcta-${i}`} checked={p.c === j} onChange={() => ponerPregunta(i, { c: j })} aria-label={`La ${"ABCD"[j]} es la correcta`} />
                <span className="letra">{"ABCD"[j]}</span>
                <input value={o} maxLength={200} placeholder={`Respuesta ${"ABCD"[j]}`} onChange={(e) => ponerPregunta(i, { o: p.o.map((x, k) => (k === j ? e.target.value : x)) })} />
              </label>
            ))}
            <textarea rows={2} value={p.e ?? ""} maxLength={600} placeholder="Explicación (se enseña si la falla): por qué la buena es la buena"
              aria-label={`Explicación de la pregunta ${i + 1}`} onChange={(e) => ponerPregunta(i, { e: e.target.value })} />
          </li>
        ))}
      </ol>
      {t.preguntas.length < 30 && <button type="button" className="btn-sec" onClick={() => setT({ ...t, preguntas: [...t.preguntas, preguntaVacia()] })}>Añadir pregunta</button>}
      <label className="casilla-test"><input type="checkbox" checked={t.publicado} onChange={(e) => setT({ ...t, publicado: e.target.checked })} /> Publicado (lo ven los alumnos; en borrador solo el equipo)</label>
      <div className="fila-botones">
        <button type="button" className="btn" disabled={ocupado} onClick={guardar}>{ocupado ? "Guardando…" : "Guardar"}</button>
        <button type="button" className="btn-sec" disabled={ocupado} onClick={() => alCerrar()}>Cancelar</button>
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      <small className="tenue">Marca la correcta con el círculo de la izquierda. Se aprueba con el 80 %.</small>
    </section>
  );
}

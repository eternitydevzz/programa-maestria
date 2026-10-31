"use client";
// Panel → Simulador (plan §8.6d, maqueta panel-gestion.html?tab=simulador): escenarios con negocio, dificultad, estado
// («Pendiente de revisión / Revisado») y encendido; el editor de los textos que interpreta Claude (en inglés).
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cambiarEscenario, guardarEscenario } from "@/lib/acciones/simulador";
import { DIFICULTAD, escenarioListo, type Escenario } from "@/lib/simulador/reglas";

export type FilaEscenario = Escenario & { revisado: boolean; activo: boolean };
const NUEVO: FilaEscenario = { id: "", nombre: "", negocio: "", ciudad: "", dificultad: "media", textos: {}, revisado: false, activo: true };

function Editor({ e, alCerrar }: { e: FilaEscenario; alCerrar: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ nombre: e.nombre, negocio: e.negocio, ciudad: e.ciudad ?? "", dificultad: e.dificultad, personaje: e.textos.personaje ?? "", contexto: e.textos.contexto ?? "", dolor: e.textos.dolor ?? "", objeciones: (e.textos.objeciones ?? []).join("\n"), saludo: e.textos.saludo ?? "" });
  const [aviso, setAviso] = useState("");
  const [guardando, empezar] = useTransition();
  const c = (k: keyof typeof f, etq: string, filas = 0, max = 600, ayuda?: string) => (
    <label className="campo">{etq}{ayuda && <small> ({ayuda})</small>}
      {filas ? <textarea rows={filas} maxLength={max} value={f[k]} onChange={(x) => setF((y) => ({ ...y, [k]: x.target.value }))} />
        : <input maxLength={max} value={f[k]} onChange={(x) => setF((y) => ({ ...y, [k]: x.target.value }))} />}
    </label>
  );
  const guardar = () => empezar(async () => {
    const r = await guardarEscenario({
      id: e.id || null, nombre: f.nombre, negocio: f.negocio, ciudad: f.ciudad, dificultad: f.dificultad,
      textos: { personaje: f.personaje, contexto: f.contexto, dolor: f.dolor, objeciones: f.objeciones.split("\n").map((x) => x.trim()).filter(Boolean), saludo: f.saludo },
    });
    setAviso(r.ok ? "Guardado ✓ · queda pendiente de revisión" : r.error.mensaje);
    if (r.ok) router.refresh();
  });
  return (
    <section className="t glass editor-escenario">
      <span className="mono">{e.id ? `Editar · ${e.nombre}` : "Nuevo escenario"}</span>
      <div className="campos-directo">
        {c("nombre", "Nombre", 0, 80)}
        {c("negocio", "Negocio", 0, 120)}
        {c("ciudad", "Ciudad", 0, 80)}
      </div>
      <label className="campo">Dificultad
        <select value={f.dificultad} onChange={(x) => setF((y) => ({ ...y, dificultad: x.target.value as Escenario["dificultad"] }))}>
          <option value="facil">Fácil</option><option value="media">Media</option><option value="dificil">Difícil</option>
        </select>
      </label>
      <p className="nota">Lo que interpreta la IA, en inglés. Sin «Quién es» y «Contexto», el escenario no se puede elegir.</p>
      {c("personaje", "Quién es", 3, 600, "nombre, edad, cómo habla")}
      {c("contexto", "Contexto del negocio", 4, 1500)}
      {c("dolor", "Su problema real", 3, 800, "solo lo cuenta si le preguntan bien")}
      {c("objeciones", "Objeciones", 4, 3000, "una por línea")}
      {c("saludo", "Cómo coge el teléfono", 0, 200)}
      <div className="fila-botones">
        <button type="button" className="btn" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar"}</button>
        <button type="button" className="btn-sec" onClick={alCerrar}>Cerrar</button>
      </div>
      {aviso && <p className="panel-aviso" role="status">{aviso}</p>}
    </section>
  );
}

export function SimuladorPanel({ lista, llamadas }: { lista: FilaEscenario[]; llamadas: { escenario_id: string; n: number }[] }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState<FilaEscenario | null>(null);
  const [haciendo, empezar] = useTransition();
  const cambiar = (id: string, c: { activo?: boolean; revisado?: boolean }) => empezar(async () => { await cambiarEscenario(id, c); router.refresh(); });
  const usos = new Map(llamadas.map((x) => [x.escenario_id, x.n]));
  return (
    <>
      <div className="barra-alta izquierda"><button type="button" className="btn" onClick={() => setAbierto(NUEVO)}>Nuevo escenario</button></div>
      <div className="dos-col sistemas-col">
        <div className="envoltura-tabla glass">
          <table className="tabla">
            <thead><tr><th>Escenario</th><th className="oc">Negocio</th><th>Dificultad</th><th>Estado</th><th className="oc">Llamadas</th><th>Encendido</th></tr></thead>
            <tbody>
              {lista.map((e) => (
                <tr key={e.id} className={abierto?.id === e.id ? "abierta" : undefined}>
                  <td><button type="button" className="enlace-titulo" onClick={() => setAbierto(e)}>{e.nombre}</button>{!escenarioListo(e) && <><br /><small className="tenue">Sin textos (llegan de system en la Fase C)</small></>}</td>
                  <td className="oc">{e.ciudad ?? e.negocio}</td>
                  <td><span className={`tipo ${DIFICULTAD[e.dificultad].color}`}>{DIFICULTAD[e.dificultad].texto}</span></td>
                  <td>
                    {e.revisado ? <span className="tipo verde">Revisado</span>
                      : <button type="button" className="tipo naranja boton-tipo" disabled={haciendo || !escenarioListo(e)} title={escenarioListo(e) ? "Marcar como revisado" : "Primero, sus textos"} onClick={() => cambiar(e.id, { revisado: true })}>Pendiente de revisión</button>}
                  </td>
                  <td className="oc num">{usos.get(e.id) ?? 0}</td>
                  <td><button type="button" role="switch" aria-checked={e.activo} aria-label={`${e.activo ? "Apagar" : "Encender"} ${e.nombre}`} className={`sw${e.activo ? "" : " no"}`} disabled={haciendo} onClick={() => cambiar(e.id, { activo: !e.activo })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {abierto ? <Editor key={abierto.id || "nuevo"} e={abierto} alCerrar={() => setAbierto(null)} />
          : <section className="t glass"><span className="mono">Editar</span><p>Abre un escenario para escribir lo que interpreta la IA. Un escenario apagado no sale a los alumnos.</p></section>}
      </div>
    </>
  );
}

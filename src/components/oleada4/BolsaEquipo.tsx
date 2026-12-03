"use client";
// Panel → Bolsa (mejora 10): crear o editar ofertas (fases que suman 800) y revisar las fases que marcan los alumnos.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { guardarOferta, revisarFase } from "@/lib/acciones/oleada4";
import type { Fase, PostulacionEquipo } from "@/lib/datos/oleada4";

type OfertaEq = { id: string; titulo: string; subtitulo: string; info: string; activa: boolean; proximamente: boolean; fases: Fase[]; postulaciones: number };
const vacia = { id: "", titulo: "", subtitulo: "", info: "", activa: true, proximamente: false, fases: [{ nombre: "Propuesta", puntos: 200 }, { nombre: "Entrega", puntos: 600 }] };

function Editor({ inicial, conPostulaciones, onFin }: { inicial: typeof vacia; conPostulaciones: boolean; onFin: () => void }) {
  const [o, setO] = useState(inicial);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const suma = o.fases.reduce((n, f) => n + (Number(f.puntos) || 0), 0);
  const fase = (i: number, cambio: Partial<{ nombre: string; puntos: number }>) => setO({ ...o, fases: o.fases.map((f, j) => (j === i ? { ...f, ...cambio } : f)) });
  const guardar = () => empezar(async () => {
    const r = await guardarOferta({ ...o, fases: o.fases.map((f) => ({ nombre: f.nombre, puntos: Number(f.puntos) })) });
    if (!r.ok) return setAviso(r.error.mensaje);
    onFin();
  });
  return (
    <div className="o4-form">
      <label>Título<input value={o.titulo} maxLength={120} onChange={(e) => setO({ ...o, titulo: e.target.value })} /></label>
      <label>Subtítulo<input value={o.subtitulo} maxLength={200} onChange={(e) => setO({ ...o, subtitulo: e.target.value })} /></label>
      <label>Información<textarea rows={5} value={o.info} maxLength={4000} onChange={(e) => setO({ ...o, info: e.target.value })} /></label>
      <label className="o4-fila"><input type="checkbox" checked={o.activa} onChange={(e) => setO({ ...o, activa: e.target.checked })} /> Abierta (la ven los alumnos)</label>
      <label className="o4-fila"><input type="checkbox" checked={o.proximamente} onChange={(e) => setO({ ...o, proximamente: e.target.checked })} /> Próximamente (se ve, pero aún no admite postulaciones)</label>
      <h3>Fases {conPostulaciones && <small className="o4-sub">(ya hay postulados: no se pueden cambiar)</small>}</h3>
      {o.fases.map((f, i) => (
        <div key={i} className="dos">
          <label>Fase {i + 1}<input value={f.nombre} disabled={conPostulaciones} maxLength={80} onChange={(e) => fase(i, { nombre: e.target.value })} /></label>
          <label>Puntos<input type="number" min={1} value={f.puntos} disabled={conPostulaciones} onChange={(e) => fase(i, { puntos: Number(e.target.value) })} /></label>
        </div>
      ))}
      {!conPostulaciones && (
        <div className="o4-fila">
          <button type="button" className="o4-mini" onClick={() => setO({ ...o, fases: [...o.fases, { nombre: "", puntos: 100 }] })}>+ Añadir fase</button>
          {o.fases.length > 1 && <button type="button" className="o4-mini" onClick={() => setO({ ...o, fases: o.fases.slice(0, -1) })}>Quitar la última</button>}
        </div>
      )}
      <p className={suma === 800 ? "guardado" : "login-error"} role="status">Suman {suma} de 800 puntos{suma === 800 ? " ✓" : ""}</p>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      <div className="o4-fila"><button type="button" className="btn" disabled={ocupado || suma !== 800} onClick={guardar}>{ocupado ? "Guardando…" : "Guardar oferta"}</button>
        <button type="button" className="o4-mini" onClick={onFin}>Cancelar</button></div>
    </div>
  );
}

export function BolsaEquipo({ ofertas, postulaciones }: { ofertas: OfertaEq[]; postulaciones: PostulacionEquipo[] }) {
  const router = useRouter();
  const [editando, setEditando] = useState<OfertaEq | "nueva" | null>(null);
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const fin = () => { setEditando(null); router.refresh(); };
  const revisar = (p: string, f: string, si: boolean) => empezar(async () => {
    const r = await revisarFase(p, f, si);
    setAviso(r.ok ? "" : r.error.mensaje);
    if (r.ok) router.refresh();
  });
  const porRevisar = postulaciones.filter((p) => p.fases.some((f) => f.estado === "hecha"));

  return (
    <div className="o4">
      <section className="o4-tarjeta solido">
        <div className="o4-fila entre"><h2>Ofertas</h2>{!editando && <button type="button" className="btn" onClick={() => setEditando("nueva")}>+ Nueva oferta</button>}</div>
        {editando && <Editor key={editando === "nueva" ? "n" : editando.id} conPostulaciones={editando !== "nueva" && editando.postulaciones > 0} onFin={fin}
          inicial={editando === "nueva" ? vacia : { id: editando.id, titulo: editando.titulo, subtitulo: editando.subtitulo, info: editando.info, activa: editando.activa, proximamente: editando.proximamente, fases: editando.fases.map((f) => ({ nombre: f.nombre, puntos: f.puntos })) }} />}
        {!editando && (
          <ul className="o4-lista">
            {!ofertas.length && <li><span className="o4-vacio">Todavía no hay ofertas.</span></li>}
            {ofertas.map((o) => (
              <li key={o.id}><span><b>{o.titulo}</b><small>{!o.activa ? "Cerrada" : o.proximamente ? "Próximamente" : "Abierta"} · {o.fases.length} fases · {o.postulaciones} postulados</small></span>
                <div className="o4-botones"><button type="button" onClick={() => setEditando(o)}>Editar</button></div></li>
            ))}
          </ul>
        )}
      </section>

      <section className="o4-tarjeta solido">
        <h2>Fases por revisar <span className="o4-etq">{porRevisar.reduce((n, p) => n + p.fases.filter((f) => f.estado === "hecha").length, 0)}</span></h2>
        {aviso && <p className="login-error" role="alert">{aviso}</p>}
        {!porRevisar.length && <p className="o4-vacio">No hay nada por revisar.</p>}
        <ul className="o4-lista">
          {porRevisar.flatMap((p) => p.fases.filter((f) => f.estado === "hecha").map((f) => (
            <li key={p.id + f.id}>
              <span className="o4-fila">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.foto ? <img className="o4-av" src={p.foto} alt="" width={40} height={40} /> : <span className="o4-av" aria-hidden="true">{p.alumno.slice(0, 1)}</span>}
                <span><b>{p.alumno}</b><small>{p.oferta} · {f.nombre} (+{f.puntos}) · <a href={p.portafolio} target="_blank" rel="noopener noreferrer">portafolio</a></small></span>
              </span>
              <div className="o4-botones">
                <button type="button" className="si" disabled={ocupado} onClick={() => revisar(p.id, f.id, true)}>Aprobar</button>
                <button type="button" disabled={ocupado} onClick={() => revisar(p.id, f.id, false)}>Devolver</button>
              </div>
            </li>
          )))}
        </ul>
      </section>

      <section className="o4-tarjeta solido">
        <h2>Postulaciones</h2>
        {!postulaciones.length && <p className="o4-vacio">Nadie se ha postulado todavía.</p>}
        <ul className="o4-lista">
          {postulaciones.map((p) => (
            <li key={p.id}><span><b>{p.alumno}</b> · {p.oferta}<small>{p.mensaje}</small>
              <small>{p.fases.map((f) => `${f.nombre}: ${f.estado}`).join(" · ")} · <a href={p.portafolio} target="_blank" rel="noopener noreferrer">portafolio</a></small></span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

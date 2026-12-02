"use client";
// Buzón de mejoras (mejora 13): los alumnos proponen, todos ven y votan; el equipo marca el estado (nueva, en marcha,
// hecha). Ordenado por votos. Quien propone puede borrar la suya mientras sea «nueva».
import { useActionState, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { borrarPropuesta, estadoPropuesta, proponerMejora, votar } from "@/lib/acciones/oleada4";
import type { Propuesta } from "@/lib/datos/oleada4";

const ESTADO = { nueva: ["Nueva", ""], en_marcha: ["En marcha", "aviso"], hecha: ["Hecha", "ok"] } as const;
type Filtro = "todas" | Propuesta["estado"];

export function Buzon({ propuestas, equipo }: { propuestas: Propuesta[]; equipo: boolean }) {
  const router = useRouter();
  const [r, proponer, enviando] = useActionState(proponerMejora, null);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [aviso, setAviso] = useState("");
  const [, empezar] = useTransition();
  const [vista, cambiar] = useOptimistic(propuestas, (l: Propuesta[], v: { id: string; si: boolean }) =>
    l.map((p) => (p.id === v.id ? { ...p, yo_voto: v.si, votos: p.votos + (v.si ? 1 : -1) } : p)));
  const lista = vista.filter((p) => filtro === "todas" || p.estado === filtro).sort((a, b) => b.votos - a.votos || b.fecha.localeCompare(a.fecha));
  const accion = (f: () => Promise<{ ok: boolean; error?: { mensaje: string } }>) => empezar(async () => {
    const x = await f();
    setAviso(x.ok ? "" : x.error?.mensaje ?? "Error");
    router.refresh();
  });
  return (
    <div className="o4">
      <div className="o4-cab solido">
        <div><span className="mono">Buzón de mejoras</span><h1>¿Qué mejorarías de la academia?</h1>
          <p>Propón una mejora o vota las que ya hay. El equipo las revisa y marca las que pone en marcha.</p></div>
      </div>
      <form action={proponer} className="o4-tarjeta solido o4-form">
        <h2>Nueva propuesta</h2>
        <label>Título<input name="titulo" required minLength={3} maxLength={120} placeholder="Ej.: Poder descargar las transcripciones" /></label>
        <label>Explícala (opcional)<textarea name="texto" rows={3} maxLength={2000} /></label>
        {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
        {r?.ok && <p className="guardado" role="status">¡Gracias! Tu propuesta ya está en el buzón ✓</p>}
        <button type="submit" className="btn" disabled={enviando}>{enviando ? "Enviando…" : "Enviar propuesta"}</button>
      </form>
      <div className="o4-fila" role="group" aria-label="Filtrar">
        {(["todas", "nueva", "en_marcha", "hecha"] as Filtro[]).map((f) => (
          <button key={f} type="button" className="o4-mini" aria-pressed={filtro === f} onClick={() => setFiltro(f)} style={filtro === f ? { background: "#0058c4", color: "#fff", borderColor: "#0058c4" } : undefined}>
            {f === "todas" ? "Todas" : ESTADO[f][0]} ({vista.filter((p) => f === "todas" || p.estado === f).length})
          </button>
        ))}
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      {!lista.length && <section className="o4-tarjeta solido"><p className="o4-vacio">Todavía no hay propuestas aquí. ¡Sé el primero!</p></section>}
      {lista.map((p) => (
        <section key={p.id} className="o4-tarjeta solido o4-prop">
          <button type="button" className="o4-voto" aria-pressed={p.yo_voto} aria-label={p.yo_voto ? `Quitar mi voto (${p.votos})` : `Votar (${p.votos})`}
            onClick={() => empezar(async () => { cambiar({ id: p.id, si: !p.yo_voto }); const x = await votar(p.id, !p.yo_voto); if (!x.ok) setAviso(x.error.mensaje); router.refresh(); })}>
            ▲<span>{p.votos}</span><small>{p.yo_voto ? "VOTADA" : "VOTAR"}</small>
          </button>
          <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
            <div className="o4-fila"><h3>{p.titulo}</h3><span className={`o4-etq ${ESTADO[p.estado][1]}`}>{ESTADO[p.estado][0]}</span></div>
            {p.texto && <p className="o4-texto">{p.texto}</p>}
            <small className="o4-sub">{p.mia ? "Tu propuesta" : p.autor} · {new Date(p.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</small>
            <div className="o4-fila">
              {equipo && (
                <select aria-label="Estado" value={p.estado} onChange={(e) => accion(() => estadoPropuesta(p.id, e.target.value))} className="o4-mini">
                  <option value="nueva">Nueva</option><option value="en_marcha">En marcha</option><option value="hecha">Hecha</option>
                </select>
              )}
              {(equipo || (p.mia && p.estado === "nueva")) && <button type="button" className="o4-mini" onClick={() => confirm("¿Borrar esta propuesta?") && accion(() => borrarPropuesta(p.id))}>Borrar</button>}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

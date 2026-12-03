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
  const [abierta, setAbierta] = useState(false);
  const [, empezar] = useTransition();
  const [vista, cambiar] = useOptimistic(propuestas, (l: Propuesta[], v: { id: string; si: boolean }) =>
    l.map((p) => (p.id === v.id ? { ...p, yo_voto: v.si, votos: p.votos + (v.si ? 1 : -1) } : p)));
  const lista = vista.filter((p) => filtro === "todas" || p.estado === filtro).sort((a, b) => b.votos - a.votos || b.fecha.localeCompare(a.fecha));
  const accion = (f: () => Promise<{ ok: boolean; error?: { mensaje: string } }>) => empezar(async () => {
    const x = await f();
    setAviso(x.ok ? "" : x.error?.mensaje ?? "Error");
    router.refresh();
  });
  const cuenta = (f: Filtro) => vista.filter((p) => f === "todas" || p.estado === f).length;
  return (
    <div className="o4 bz">
      {/* Rebranding (Cristian, 3 dic; maqueta genesis-buzon.html): portada con cifras y dos columnas, proponer a la
          izquierda (compacta: se abre al tocar el título) y las propuestas a la derecha, con el voto a la izquierda */}
      <section className="bz-portada">
        <div><span className="mono">Buzón de mejoras</span><h1>¿Qué <em>mejorarías</em> de la academia?</h1>
          <p>Propón una mejora o vota las que ya hay. El equipo las revisa y marca las que pone en marcha.</p></div>
        <div className="bo-cifras bz-cifras">
          <div><b>{cuenta("todas")}</b><small>{cuenta("todas") === 1 ? "propuesta" : "propuestas"}</small></div>
          <div className="marcha"><b>{cuenta("en_marcha")}</b><small>en marcha</small></div>
          <div className="hecha"><b>{cuenta("hecha")}</b><small>{cuenta("hecha") === 1 ? "hecha" : "hechas"}</small></div>
        </div>
      </section>
      <div className="bz-dos">
        <aside className="bz-lado">
          <form action={proponer} className={`bz-proponer${abierta ? " abierta" : ""}`} onFocus={() => setAbierta(true)}>
            <h2>Nueva propuesta</h2>
            <label>Título<input name="titulo" required minLength={3} maxLength={120} placeholder="Ej.: Poder descargar las transcripciones" /></label>
            <div className="bz-mas">
              <label>Explícala (opcional)<textarea name="texto" rows={4} maxLength={2000} placeholder="Qué problema resuelve y cómo lo imaginas" /></label>
              {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
              <button type="submit" className="bo-btn" disabled={enviando}>{enviando ? "Enviando…" : "Enviar propuesta"}</button>
            </div>
            {r?.ok && <p className="guardado" role="status">¡Gracias! Tu propuesta ya está en el buzón ✓</p>}
          </form>
          <div className="bz-como"><span className="mono">Cómo funciona</span>
            <ol><li><span><b>Propones</b>Una idea por propuesta, con un título claro.</span></li><li><span><b>La comunidad vota</b>Las más votadas suben arriba.</span></li><li><span><b>El equipo la revisa</b>Y la marca en marcha o hecha.</span></li></ol></div>
        </aside>
        <section>
          <div className="bz-barra">
            <div className="bz-pest" role="group" aria-label="Filtrar">
              {(["todas", "nueva", "en_marcha", "hecha"] as Filtro[]).map((f) => (
                <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{f === "todas" ? "Todas" : ESTADO[f][0]}<span>{cuenta(f)}</span></button>
              ))}
            </div>
            <span className="bz-orden">Más votadas primero</span>
          </div>
          {aviso && <p className="login-error" role="alert">{aviso}</p>}
          {!lista.length && <p className="bo-vacio">Todavía no hay propuestas aquí. ¡Sé el primero!</p>}
          <div className="bz-lista">
            {lista.map((p) => (
              <article key={p.id} className="bz-prop">
                <button type="button" className="bz-voto" aria-pressed={p.yo_voto} aria-label={p.yo_voto ? `Quitar mi voto (${p.votos})` : `Votar (${p.votos})`}
                  onClick={() => empezar(async () => { cambiar({ id: p.id, si: !p.yo_voto }); const x = await votar(p.id, !p.yo_voto); if (!x.ok) setAviso(x.error.mensaje); router.refresh(); })}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg><b>{p.votos}</b>
                </button>
                <div className="bz-txt">
                  <h3>{p.titulo}</h3>
                  {p.texto && <p>{p.texto}</p>}
                  <div className="bz-meta">
                    <span className={`bz-est ${p.estado}`}>{ESTADO[p.estado][0]}</span>
                    <span className={p.mia ? "mia" : undefined}>{p.mia ? "Tu propuesta" : p.autor}</span>
                    <span>· {new Date(p.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</span>
                    {equipo && (
                      <select aria-label="Estado" value={p.estado} onChange={(e) => accion(() => estadoPropuesta(p.id, e.target.value))} className="o4-mini">
                        <option value="nueva">Nueva</option><option value="en_marcha">En marcha</option><option value="hecha">Hecha</option>
                      </select>
                    )}
                    {(equipo || (p.mia && p.estado === "nueva")) && <button type="button" className="o4-mini" onClick={() => confirm("¿Borrar esta propuesta?") && accion(() => borrarPropuesta(p.id))}>Borrar</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

"use client";
// «Mis tareas» (mejora 15): todo lo que el alumno tiene que hacer, por grupos (del equipo, exámenes y tests, cada módulo).
// Marca y desmarca al momento (optimista); si falla, vuelve atrás y lo dice. Estilo de «Mis notas» v2 (fondo sólido).
import Link from "next/link";
import { useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { marcarTarea } from "@/lib/acciones/tareas";
import { agruparTareas, porHacer, type EstadoTarea, type Tarea } from "@/lib/tareas/tareas";

const ETIQUETA: Record<EstadoTarea, string> = { pendiente: "Por hacer", hecha: "Hecha", aprobada: "Aprobada", devuelta: "Devuelta: revísala" };
const ENTREGABLE: Record<string, string> = { enviado: "Entregable enviado", a_corregir: "Entregable a corregir", aprobado: "Entregable aprobado" };
type Filtro = "hacer" | "hechas" | "todas";

export function MisTareas({ tareas: deEntrada, conEntregables }: { tareas: Tarea[]; conEntregables: boolean }) {
  const [tareas, setTareas] = useState(deEntrada);
  const [filtro, setFiltro] = useState<Filtro>("hacer");
  const [aviso, setAviso] = useState("");
  const [, empezar] = useTransition();
  const quedan = porHacer(tareas);
  const hechas = tareas.length - quedan;
  const vista = tareas.filter((t) => filtro === "todas" || (filtro === "hacer" ? t.estado === "pendiente" || t.estado === "devuelta" : t.estado === "hecha" || t.estado === "aprobada"));

  const marcar = (t: Tarea) => {
    if (!t.marcable || t.estado === "aprobada" || t.origen === "examen" || t.origen === "nivel") return;
    const hecha = t.estado !== "hecha";
    const poner = (e: EstadoTarea) => setTareas((l) => l.map((x) => (x.origen === t.origen && x.id === t.id ? { ...x, estado: e } : x)));
    poner(hecha ? "hecha" : "pendiente");
    setAviso("");
    empezar(async () => {
      const r = await marcarTarea(t.origen as "clase" | "manual", t.id, hecha);
      if (!r.ok) { poner(t.estado); setAviso(r.error.mensaje); }
    });
  };
  const chip = (id: Filtro, etq: string, n: number) => (
    <button type="button" className="nv-chip" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{etq}<span>{n}</span></button>
  );

  return (
    <div className="tr">
      <div className="nv-cab solido">
        <div><span className="mono">Mis tareas</span><h1>{quedan ? `Te ${quedan === 1 ? "queda 1 tarea" : `quedan ${quedan} tareas`}` : "¡Lo tienes todo al día!"}</h1>
          <p>Lo que te toca hacer en las clases que tienes abiertas, los exámenes y lo que te pide el equipo.</p></div>
      </div>
      <div className="nv-chips tr-filtros" role="group" aria-label="Filtrar tareas">
        {chip("hacer", "Por hacer", quedan)}{chip("hechas", "Hechas", hechas)}{chip("todas", "Todas", tareas.length)}
      </div>
      {aviso && <p className="login-error" role="alert">{aviso}</p>}
      {!vista.length && (
        <section className="tr-vacio solido">
          <Icon nombre="check" />
          <h2>{filtro === "hacer" ? "No te queda nada por hacer" : "Todavía no hay nada aquí"}</h2>
          <p>{filtro === "hacer" ? "Cuando se abra un módulo nuevo o el equipo te ponga una tarea, aparecerá aquí." : "Las tareas que marques como hechas aparecerán aquí."}</p>
          <Link className="btn" href="/classroom">Ir al Classroom <Icon nombre="derecha" /></Link>
        </section>
      )}
      {agruparTareas(vista).map((g) => (
        <section key={g.grupo} className="tr-grupo">
          <h2 className="tr-grupo-tit solido">{g.grupo}<small>{g.tareas.length}</small></h2>
          <ul className="tr-lista">
            {g.tareas.map((t) => {
              const fija = !t.marcable || t.estado === "aprobada";
              const ok = t.estado === "hecha" || t.estado === "aprobada";
              return (
                <li key={`${t.origen}-${t.id}`} className={`tr-tarea solido${ok ? " ok" : ""}${t.estado === "devuelta" ? " devuelta" : ""}`}>
                  <button type="button" className="tr-check" aria-pressed={ok} disabled={fija} onClick={() => marcar(t)}
                    aria-label={fija ? (ok ? "Aprobada" : "Se marca sola al aprobarlo") : ok ? `Desmarcar: ${t.titulo}` : `Marcar como hecha: ${t.titulo}`}
                    title={t.marcable ? undefined : "Se marca sola al aprobarlo"}>
                    {ok && <Icon nombre="check" />}
                  </button>
                  <div className="tr-cuerpo">
                    <div className="tr-arriba">
                      <b>{t.titulo}</b>
                      <span className={`tr-estado ${t.estado}`}>{ETIQUETA[t.estado]}</span>
                      {conEntregables && t.entregable && <span className="tr-estado ent">{ENTREGABLE[t.entregable] ?? t.entregable}</span>}
                    </div>
                    {t.detalle && <p>{t.detalle}</p>}
                    {t.enlace && (
                      <div className="tr-enlaces">
                        {t.enlace.startsWith("/")
                          ? <Link className="tr-ir" href={t.enlace}>{t.origen === "clase" ? "Ir a la clase" : t.origen === "manual" ? "Abrir" : "Hacerlo"} <Icon nombre="derecha" /></Link>
                          : <a className="tr-ir" href={t.enlace} target="_blank" rel="noopener noreferrer">Abrir <Icon nombre="externo" /></a>}
                        {/* Ya envió su entregable: lo ve (y el feedback del equipo) en la pestaña «Tu tarea» de la clase */}
                        {conEntregables && t.entregable && t.origen === "clase" && t.enlace.startsWith("/") && (
                          <Link className="tr-ir tr-ver" href={`${t.enlace}#tarea`}>Ver mi tarea <Icon nombre="derecha" /></Link>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

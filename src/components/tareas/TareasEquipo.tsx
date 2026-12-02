"use client";
// Panel → Tareas (mejora 15): arriba, crear una tarea (para todos o para un alumno); debajo, las que marcan los alumnos,
// con nombre y foto, para aprobar, devolver, desmarcar o borrar. Al tocar un alumno se ven solo las suyas y un enlace a su
// ficha (progreso). Las tareas a mano, al final, con «Borrar».
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { borrarTareaManual, crearTarea, revisarTarea } from "@/lib/acciones/tareas";
import type { FilaRevision, TareaManual } from "@/lib/datos/tareas";

const ESTADO: Record<string, string> = { hecha: "Por revisar", aprobada: "Aprobada", devuelta: "Devuelta", pendiente: "" };
const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

export function TareasEquipo({ revision, manuales, alumnos }: { revision: FilaRevision[]; manuales: TareaManual[]; alumnos: { id: string; nombre: string }[] }) {
  const [r, crear, creando] = useActionState(crearTarea, null);
  const [filtro, setFiltro] = useState<"hecha" | "todas">("hecha");
  const [alumno, setAlumno] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [pendiente, empezar] = useTransition();
  const filas = revision.filter((f) => (filtro === "todas" || f.estado === "hecha") && (!alumno || f.alumnoId === alumno));
  const elegido = alumno ? revision.find((f) => f.alumnoId === alumno) : null;

  const decidir = (f: FilaRevision, que: "aprobar" | "devolver" | "desmarcar" | "borrar") =>
    empezar(async () => {
      if ((que === "borrar" || que === "desmarcar") && !confirm(que === "borrar" ? "¿Borrar esta tarea de su lista?" : "¿Desmarcarla? Volverá a estar por hacer.")) return;
      const x = await revisarTarea(f.alumnoId, f.origen, f.referencia, que);
      setAviso(x.ok ? "" : x.error.mensaje);
    });

  return (
    <div className="tq">
      <form action={crear} className="tq-form solido">
        <h2>Nueva tarea</h2>
        <div className="tq-campos">
          <label>Título<input name="titulo" required minLength={2} maxLength={120} placeholder="Ej.: Sube tu primera web" /></label>
          <label>Para<select name="alumno" defaultValue=""><option value="">Todos los alumnos</option>{alumnos.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
          <label className="ancho">Qué tiene que hacer<textarea name="detalle" rows={3} maxLength={2000} /></label>
          <label className="ancho">Enlace (opcional)<input name="enlace" maxLength={500} placeholder="https://… o /classroom/…" /></label>
        </div>
        {r && !r.ok && <p className="login-error" role="alert">{r.error.mensaje}</p>}
        {r?.ok && <p className="guardado" role="status">Tarea creada ✓</p>}
        <button type="submit" className="btn" disabled={creando}>{creando ? "Creando…" : "Crear tarea"}</button>
      </form>

      <section className="tq-sec solido" aria-label="Tareas de los alumnos">
        <h2>{elegido ? <>Tareas de {elegido.nombre} · <Link href={`/admin/alumnos?id=${elegido.alumnoId}`}>ver su progreso</Link></> : "Tareas marcadas por los alumnos"}</h2>
        <div className="nv-chips" role="group" aria-label="Filtrar">
          <button type="button" className="nv-chip" aria-pressed={filtro === "hecha"} onClick={() => setFiltro("hecha")}>Por revisar<span>{revision.filter((f) => f.estado === "hecha").length}</span></button>
          <button type="button" className="nv-chip" aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas<span>{revision.length}</span></button>
          {alumno && <button type="button" className="nv-chip" onClick={() => setAlumno(null)}>Quitar alumno ✕</button>}
        </div>
        {aviso && <p className="login-error" role="alert">{aviso}</p>}
        {!filas.length && <p className="nv-fecha">No hay tareas aquí.</p>}
        {filas.map((f) => (
          <div key={`${f.alumnoId}-${f.origen}-${f.referencia}`} className="tq-fila">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.foto ? <img className="tq-av" src={f.foto} alt="" width={40} height={40} /> : <span className="tq-av" aria-hidden="true">{f.nombre.slice(0, 1)}</span>}
            <div>
              <button type="button" className="enlace-azul" onClick={() => setAlumno(f.alumnoId)}><b>{f.nombre}</b></button>
              <small>{f.titulo} · {ESTADO[f.estado]} · {fecha(f.fecha)}</small>
            </div>
            <div className="tq-botones">
              {f.estado !== "aprobada" && <button type="button" className="si" disabled={pendiente} onClick={() => decidir(f, "aprobar")}>Aprobar</button>}
              {f.estado !== "devuelta" && <button type="button" disabled={pendiente} onClick={() => decidir(f, "devolver")}>Devolver</button>}
              <button type="button" disabled={pendiente} onClick={() => decidir(f, "desmarcar")}>Desmarcar</button>
              <button type="button" className="mal" disabled={pendiente} onClick={() => decidir(f, "borrar")}>Borrar</button>
            </div>
          </div>
        ))}
      </section>

      <section className="tq-sec solido" aria-label="Tareas puestas por el equipo">
        <h2>Tareas puestas a mano</h2>
        {!manuales.length && <p className="nv-fecha">Todavía no hay ninguna.</p>}
        {manuales.map((t) => (
          <div key={t.id} className="tq-fila">
            <span className="tq-av" aria-hidden="true">✓</span>
            <div><b>{t.titulo}</b><small>Para: {t.para} · {fecha(t.fecha)}{t.detalle ? ` · ${t.detalle.slice(0, 80)}` : ""}</small></div>
            <div className="tq-botones">
              <button type="button" className="mal" disabled={pendiente} onClick={() => empezar(async () => {
                if (!confirm(`¿Borrar «${t.titulo}»? Desaparece de la lista de los alumnos.`)) return;
                const x = await borrarTareaManual(t.id);
                setAviso(x.ok ? "" : x.error.mensaje);
              })}>Borrar</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

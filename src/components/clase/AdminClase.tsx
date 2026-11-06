"use client";
// Barra del equipo en la página de la clase (Cristian, 2 nov: editar sin ir al panel). «Editar clase» abre el mismo
// editor del panel (título, publicada u oculta, vídeo, contenido, IA, archivos, skills…) en una ventana; «+ Nueva
// clase» la añade al final del módulo; «Entregables» enseña los que han enviado los alumnos en esta clase.
// Las ventanas van fuera de la página (portal en <body>): el editor usa clases (.pestanas, .video) que en la página de
// clase tienen otro estilo.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { EditorClase, type Pestana } from "@/components/panel/contenido/EditorClase";
import { usePanel } from "@/components/panel/contenido/usePanel";
import { Modal } from "@/components/ui/Modal";
import { crearClase, subirPortada } from "@/lib/acciones/contenido";
import { EVENTO_EDITAR } from "./eventos";
import type { ModuloArbol } from "@/lib/contenido/arbol";

export type EntregableClase = { id: string; alumno: string; estado: string; fecha: string };

const ESTADO: Record<string, string> = { enviado: "Por revisar", aprobado: "Aprobado", a_corregir: "A corregir" };

function Editor({ arbol, claseId, pestana }: { arbol: ModuloArbol[]; claseId: string; pestana: Pestana }) {
  const panel = usePanel(arbol);
  return (
    <div className="z-panel">
      <div className="pcont"><EditorClase claseId={claseId} panel={panel} pestanaInicial={pestana} /></div>
    </div>
  );
}


export function AdminClase({ arbol, claseId, moduloSlug, moduloId, entregables }: { arbol: ModuloArbol[]; claseId: string; moduloSlug: string; moduloId: string; entregables: EntregableClase[] | null }) {
  const router = useRouter();
  const [ventana, setVentana] = useState<"" | "editar" | "nueva" | "entregables">("");
  const [pestana, setPestana] = useState<Pestana>("datos");
  useEffect(() => {
    const abrir = (e: Event) => { setPestana((e as CustomEvent<Pestana>).detail); setVentana("editar"); };
    addEventListener(EVENTO_EDITAR, abrir);
    return () => removeEventListener(EVENTO_EDITAR, abrir);
  }, []);
  const [titulo, setTitulo] = useState("");
  const [grupo, setGrupo] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, empezar] = useTransition();
  const cerrar = () => {
    const recargar = ventana === "editar";
    setVentana("");
    if (recargar) router.refresh();   // lo guardado en el editor se ve al cerrar
  };
  const nueva = () =>
    empezar(async () => {
      const r = await crearClase(moduloId, titulo.trim(), grupo.trim());
      if (!r.ok) return setAviso(r.error.mensaje);
      setVentana("");
      setTitulo("");
      setGrupo("");
      router.push(`/classroom/${moduloSlug}/${r.datos.num}`);
    });
  const enBody = (n: React.ReactNode) => (typeof document === "undefined" ? null : createPortal(n, document.body));

  return (
    <div className="admin-clase">
      <span className="mono">Equipo</span>
      <button type="button" className="btn" onClick={() => { setPestana("datos"); setVentana("editar"); }}><Icon nombre="engranaje" /> Editar clase</button>
      {/* Miniatura del módulo (la que sale en el vídeo y en la lista): la misma que «Cambiar portada» del Classroom */}
      <label className="btn-sec">
        {ocupado ? "Subiendo…" : "Cambiar miniatura"}
        <input type="file" accept="image/*" hidden disabled={ocupado} onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          const datos = new FormData();
          datos.set("portada", f);
          empezar(async () => {
            const r = await subirPortada(moduloId, datos);
            if (!r.ok) return setAviso(r.error.mensaje);
            setAviso("");
            router.refresh();
          });
        }} />
      </label>
      <button type="button" className="btn-sec" onClick={() => { setAviso(""); setVentana("nueva"); }}>+ Nueva clase</button>
      {entregables && <button type="button" className="btn-sec" onClick={() => setVentana("entregables")}>Entregables ({entregables.length})</button>}
      {aviso && !ventana && <span className="login-error" role="alert">{aviso}</span>}

      {ventana === "editar" && enBody(
        <Modal abierto onCerrar={cerrar} ancho>
          <Editor arbol={arbol} claseId={claseId} pestana={pestana} />
        </Modal>,
      )}

      {ventana === "nueva" && enBody(
        <Modal abierto onCerrar={cerrar} etiquetadoPor="nueva-clase">
          <form className="editor-mod" onSubmit={(e) => { e.preventDefault(); nueva(); }}>
            <span className="mono">Nueva clase</span>
            <h2 id="nueva-clase">Nueva clase al final del módulo</h2>
            <label className="campo"><span>Título</span>
              <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} autoFocus placeholder="Por ejemplo: Tu primer cliente en 7 días" />
            </label>
            <label className="campo"><span>Grupo nuevo (opcional)</span>
              <input value={grupo} onChange={(e) => setGrupo(e.target.value)} maxLength={120} placeholder="Vacío: va en el último grupo del módulo" />
            </label>
            <small style={{ color: "var(--muted)" }}>Se crea en borrador: los alumnos no la ven hasta que la publiques en «Editar clase».</small>
            {aviso && <p className="login-error" role="alert">{aviso}</p>}
            <div className="pie-editor"><span /><button type="submit" className="btn" disabled={ocupado || titulo.trim().length < 2}>Crear clase</button></div>
          </form>
        </Modal>,
      )}

      {ventana === "entregables" && entregables && enBody(
        <Modal abierto onCerrar={cerrar} etiquetadoPor="entregables-clase">
          <div className="editor-mod">
            <span className="mono">Entregables de esta clase</span>
            <h2 id="entregables-clase">{entregables.length ? `${entregables.length} ${entregables.length === 1 ? "entregable" : "entregables"}` : "Todavía no hay entregables"}</h2>
            {entregables.length > 0 && (
              <ul className="lista-entregables">
                {entregables.map((e) => (
                  <li key={e.id}>
                    <b>{e.alumno}</b>
                    <span className="tipo">{ESTADO[e.estado] ?? e.estado}</span>
                    <small>{new Date(e.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</small>
                  </li>
                ))}
              </ul>
            )}
            <div className="pie-editor"><span /><Link className="btn" href="/admin/entregables">Revisarlos en el panel <Icon nombre="derecha" /></Link></div>
          </div>
        </Modal>,
      )}
    </div>
  );
}

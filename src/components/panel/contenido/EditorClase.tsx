"use client";
// Editor de clase por pestañas (Fase 3 · entrega 2, maqueta panel-contenido.html). Datos y Archivos se guardan
// solos al momento (como el árbol); el resto de pestañas se editan en borrador y se guardan con «Guardar cambios»
// (un punto en la pestaña marca lo que falta por guardar). Al cambiar de clase o salir, lo pendiente se guarda.
// «Publicar» pide antes guardar, para no publicar a medias. «Generar con IA» (entrega 3) propone bloques y, al
// aceptarlos, los pone aquí en borrador como si se hubieran escrito a mano.
import { useCallback, useEffect, useRef, useState } from "react";
import { guardarContenido, guardarRelacionados, guardarSkills, leerClaseEditor, type DatosEditor, type RecursoEditor } from "@/lib/acciones/editor-clase";
import type { Diagrama, PromptClase } from "@/lib/clase/contenido";
import { buscarClase } from "@/lib/contenido/arbol";
import { lineas, type CambiosContenido, type SkillEditor } from "@/lib/contenido/editor";
import { EditorArchivos } from "./EditorArchivos";
import { EditorDiagrama } from "./EditorDiagrama";
import { EditorRelacionados } from "./EditorRelacionados";
import { EditorSkills } from "./EditorSkills";
import { GenerarIA, type ContenidoActual } from "./GenerarIA";
import { PestanaDatos, PestanaPrompts, PestanaTexto, PestanaVideo } from "./PestanasEditor";
import { PestanaTranscripcion } from "./PestanaTranscripcion";
import { TextoEditable } from "./TextoEditable";
import type { usePanel } from "./usePanel";

type Panel = ReturnType<typeof usePanel>;

// Lo que se edita en borrador (rúbrica y checklist como texto: una línea por criterio o paso)
export type Formulario = {
  bunny_video_id: string; resumen: string; transcripcion: string; tu_tarea: string; rubrica: string; checklist: string;
  prompts: PromptClase[]; diagrama: Diagrama | null; skills: SkillEditor[]; relacionados: RecursoEditor[];
};
type Campo = keyof Formulario;

const PESTANAS = {
  datos: { t: "Datos", campos: [] }, video: { t: "Vídeo", campos: ["bunny_video_id"] }, rubrica: { t: "Rúbrica", campos: ["tu_tarea", "rubrica"] },
  transcripcion: { t: "Transcripción", campos: ["transcripcion"] }, generar: { t: "Generar con IA", campos: [] }, resumen: { t: "Resumen", campos: ["resumen"] },
  checklist: { t: "Checklist", campos: ["checklist"] }, diagrama: { t: "Diagrama", campos: ["diagrama"] }, prompts: { t: "Prompts", campos: ["prompts"] },
  skills: { t: "Skills", campos: ["skills"] }, archivos: { t: "Archivos", campos: [] }, relacionados: { t: "Relacionados", campos: ["relacionados"] },
  vista: { t: "Vista previa", campos: [] },
} satisfies Record<string, { t: string; campos: Campo[] }>;
export type Pestana = keyof typeof PESTANAS;

const CONTENIDO: Campo[] = ["bunny_video_id", "resumen", "transcripcion", "tu_tarea", "rubrica", "checklist", "prompts", "diagrama"];

function aFormulario(d: DatosEditor): Formulario {
  const c = d.contenido;
  return {
    bunny_video_id: c.bunny_video_id ?? "", resumen: c.resumen ?? "", transcripcion: c.transcripcion ?? "", tu_tarea: c.tu_tarea ?? "",
    rubrica: c.rubrica.join("\n"), checklist: c.checklist.join("\n"), prompts: c.prompts, diagrama: c.diagrama,
    skills: d.skills, relacionados: d.relacionados,
  };
}

// Del formulario a lo que guarda guardarContenido (solo los campos tocados)
function aCambios(f: Formulario, campos: Campo[]): CambiosContenido {
  const c: CambiosContenido = {};
  for (const k of campos) {
    if (k === "rubrica" || k === "checklist") c[k] = lineas(f[k]);
    else if (k === "prompts" || k === "diagrama") Object.assign(c, { [k]: f[k] });
    else if (k === "bunny_video_id" || k === "resumen" || k === "transcripcion" || k === "tu_tarea") c[k] = f[k];
  }
  return c;
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Un bloque aceptado, con la forma del formulario (rúbrica y checklist como texto: una línea por criterio o paso)
function deIA(b: keyof ContenidoActual, v: unknown): Partial<Formulario> {
  switch (b) {
    case "checklist": case "rubrica": return { [b]: (v as string[]).join("\n") };
    case "resumen": case "tu_tarea": return { [b]: v as string };
    case "prompts": return { prompts: v as PromptClase[] };
    case "diagrama": return { diagrama: v as Diagrama };
  }
}

// Lo que hay ahora en el formulario (también lo que aún no se guardó), con la forma del JSON de «Generar con IA»
const actualParaIA = (f: Formulario): ContenidoActual => ({
  resumen: f.resumen, tu_tarea: f.tu_tarea, checklist: lineas(f.checklist), rubrica: lineas(f.rubrica), prompts: f.prompts, diagrama: f.diagrama,
});

export function EditorClase({ claseId, panel, pestanaInicial = "datos" }: { claseId: string; panel: Panel; pestanaInicial?: Pestana }) {
  const [datos, setDatos] = useState<DatosEditor | null>(null);
  const [error, setError] = useState("");
  const [pestana, setPestana] = useState<Pestana>(pestanaInicial);
  const [como, setComo] = useState<"club" | "completo">("club");
  const [form, setForm] = useState<Formulario | null>(null);
  const [original, setOriginal] = useState<Formulario | null>(null);
  const [vistaN, setVistaN] = useState(0);   // recarga la vista previa después de guardar
  const versionContenido = useRef<string | null>(null);

  useEffect(() => {
    let vivo = true;
    leerClaseEditor(claseId).then((r) => {
      if (!vivo) return;
      if (!r.ok) return setError(r.error.mensaje);
      versionContenido.current = r.datos.versionContenido;
      setDatos(r.datos);
      setForm(aFormulario(r.datos));
      setOriginal(aFormulario(r.datos));
    }).catch(() => vivo && setError("Sin conexión. Revisa tu internet y recarga la página."));
    return () => { vivo = false; };
  }, [claseId]);

  // En pantallas estrechas las pestañas se desplazan: la elegida se trae a la vista
  const refPestanas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = refPestanas.current?.querySelector<HTMLElement>("button.si");
    if (b && refPestanas.current) refPestanas.current.scrollLeft = b.offsetLeft - refPestanas.current.clientWidth / 2 + b.clientWidth / 2;
  }, [pestana, datos]);

  const sucios = form && original ? (Object.keys(form) as Campo[]).filter((k) => !igual(form[k], original[k])) : [];

  // Guarda lo pendiente en la cola del panel («Guardando…» / «Guardado ✓» arriba). Lee del ref: sirve también al salir.
  // (panel es un objeto nuevo en cada render: va en el ref para que guardarTodo no cambie y no se dispare al salir)
  const vivoRef = useRef({ form, sucios, panel });
  useEffect(() => { vivoRef.current = { form, sucios, panel }; });
  const guardarTodo = useCallback(() => {
    const { form: f, sucios: s, panel: p } = vivoRef.current;
    if (!f || !s.length) return;
    const contenido = s.filter((k) => CONTENIDO.includes(k));
    const hecho = (campos: Campo[]) => setOriginal((o) => (o ? { ...o, ...Object.fromEntries(campos.map((k) => [k, f[k]])) } : o));
    if (contenido.length)
      p.guardar(
        () => guardarContenido(claseId, versionContenido.current, aCambios(f, contenido)),
        () => {},
        (d) => {
          versionContenido.current = d.version; hecho(contenido); setVistaN((n) => n + 1);
          if (contenido.includes("bunny_video_id")) p.marcarVideo(claseId, Boolean(f.bunny_video_id.trim()));
        },
      );
    if (s.includes("skills"))
      p.guardar(() => guardarSkills(claseId, f.skills), () => {}, (ids) => {
        // Las skills nuevas reciben su id: así el siguiente guardado no las duplica
        const conId = f.skills.map((x, i) => ({ ...x, id: ids[i]?.id ?? x.id }));
        setForm((x) => (x ? { ...x, skills: conId } : x));
        setOriginal((o) => (o ? { ...o, skills: conId } : o));
        setVistaN((n) => n + 1);
      });
    if (s.includes("relacionados"))
      p.guardar(() => guardarRelacionados(claseId, f.relacionados.map((r) => r.id)), () => {}, () => hecho(["relacionados"]));
  }, [claseId]);

  // Al cambiar de clase (se desmonta) o cerrar la pestaña con algo sin guardar: se guarda / se avisa
  useEffect(() => () => guardarTodo(), [guardarTodo]);
  useEffect(() => {
    if (!sucios.length) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", aviso);
    return () => removeEventListener("beforeunload", aviso);
  }, [sucios.length]);

  const o = buscarClase(panel.lista, claseId);
  if (!o) return null;
  const { modulo: m, clase: c } = o;
  if (error) return <section className="editor glass"><p className="aviso-ed" role="alert">{error}</p></section>;
  if (!datos || !form) return <section className="editor glass"><p className="ayuda-ed">Abriendo la clase…</p></section>;

  const poner = <K extends Campo>(k: K, v: Formulario[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const publicada = c.estado === "publicada";
  const verComo = (x: "club" | "completo") => { setComo(x); setPestana("vista"); };

  return (
    <section className="editor glass" aria-label={`Editar ${c.titulo}`}>
      <div>
        <span className="mono">{m.codigo} · {m.titulo} · Clase {c.num}</span>
        <TextoEditable como="h2" className="titulo-ed" etiqueta="Título de la clase" valor={c.titulo} alGuardar={(t) => panel.cambiarTituloClase(c.id, t)} />
      </div>

      <div className="pestanas" ref={refPestanas} role="tablist" aria-label="Partes de la clase">
        {(Object.entries(PESTANAS) as [Pestana, (typeof PESTANAS)[Pestana]][]).map(([k, p]) => (
          <button key={k} type="button" role="tab" aria-selected={k === pestana} className={k === pestana ? "si" : ""} onClick={() => setPestana(k)}>
            {p.t}{(p.campos as Campo[]).some((x) => sucios.includes(x)) && <i className="punto" aria-label="sin guardar" />}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="ed-panel">
        {pestana === "datos" && <PestanaDatos claseId={claseId} panel={panel} datos={datos} alCambiarDatos={(d) => setDatos({ ...datos, clase: { ...datos.clase, ...d } })}
          alDestacar={(esta) => setDatos((x) => (x ? { ...x, destacada: { ...x.destacada, esta } } : x))} />}
        {pestana === "video" && <PestanaVideo valor={form.bunny_video_id} titulo={`${m.codigo} · ${c.num} · ${c.titulo}`} alCambiar={(v) => poner("bunny_video_id", v)} />}
        {pestana === "rubrica" && (
          <>
            <PestanaTexto etiqueta="Tu tarea" ayuda="Lo que hace el alumno al acabar la clase. Lo ven los dos planes." valor={form.tu_tarea} filas={4} alCambiar={(v) => poner("tu_tarea", v)} />
            <PestanaTexto etiqueta="Rúbrica del entregable" ayuda="Un criterio por línea. Solo la ve el programa completo. Vacía = la rúbrica genérica." valor={form.rubrica} filas={6} alCambiar={(v) => poner("rubrica", v)} />
          </>
        )}
        {pestana === "transcripcion" && (
          <PestanaTranscripcion valor={form.transcripcion} duracion={datos.clase.duracion} alCambiar={(v) => poner("transcripcion", v)}
            alUsarParaGenerar={() => { guardarTodo(); setPestana("generar"); }} />
        )}
        {pestana === "generar" && (
          <GenerarIA claseId={claseId} actual={actualParaIA(form)} transcripcionSinGuardar={sucios.includes("transcripcion")} recarga={vistaN}
            alAceptar={(b, v) => setForm((f) => (f ? { ...f, ...deIA(b, v) } : f))} />
        )}
        {pestana === "resumen" && <PestanaTexto etiqueta="Resumen («En corto»)" ayuda="Dos o tres frases: qué aprende y qué se lleva." valor={form.resumen} filas={5} alCambiar={(v) => poner("resumen", v)} />}
        {pestana === "checklist" && <PestanaTexto etiqueta="Pasos de la clase" ayuda="Un paso por línea (como mucho 30). El alumno los marca uno a uno." valor={form.checklist} filas={10} alCambiar={(v) => poner("checklist", v)} />}
        {pestana === "diagrama" && <EditorDiagrama valor={form.diagrama} alCambiar={(v) => poner("diagrama", v)} />}
        {pestana === "prompts" && <PestanaPrompts valor={form.prompts} alCambiar={(v) => poner("prompts", v)} />}
        {pestana === "skills" && <EditorSkills valor={form.skills} alCambiar={(v) => poner("skills", v)} />}
        {pestana === "archivos" && <EditorArchivos claseId={claseId} inicial={datos.archivos} alCambiar={(a) => { setDatos({ ...datos, archivos: a }); setVistaN((n) => n + 1); }} />}
        {pestana === "relacionados" && <EditorRelacionados valor={form.relacionados} alCambiar={(v) => poner("relacionados", v)} />}
        {pestana === "vista" && (
          <>
            <div className="seg" role="group" aria-label="Ver como">
              <button type="button" aria-pressed={como === "club"} onClick={() => setComo("club")}>Como alumno del Club</button>
              <button type="button" aria-pressed={como === "completo"} onClick={() => setComo("completo")}>Como alumno del completo</button>
            </div>
            {sucios.length > 0 && <p className="aviso-ed">La vista previa enseña lo guardado: guarda para ver tus cambios.</p>}
            <iframe key={`${como}-${vistaN}-${c.version}`} className="vista-previa" title="Vista previa de la clase" src={`/admin/contenido/vista/${claseId}?como=${como}`} />
          </>
        )}
      </div>

      <div className="pie-ed">
        <div className="fila-botones">
          <button type="button" className="btn peque" disabled={!sucios.length} onClick={guardarTodo}>
            {sucios.length ? "Guardar cambios" : "Todo guardado"}
          </button>
          <button type="button" className="btn-sec peque" onClick={() => verComo("club")}>Vista previa: Club</button>
          <button type="button" className="btn-sec peque" onClick={() => verComo("completo")}>Vista previa: Completo</button>
        </div>
        {publicada ? (
          <span className="fila-botones">
            <span className="tipo verde">Publicada</span>
            <button type="button" className="btn-sec peque" onClick={() => panel.cambiarClase(claseId, { publicada: false }, "Pasar a borrador")}>Pasar a borrador</button>
          </span>
        ) : (
          <span className="fila-botones">
            {sucios.length > 0 && <span className="ayuda-ed">Guarda antes de publicar</span>}
            <button type="button" className="btn peque" disabled={sucios.length > 0} onClick={() => panel.cambiarClase(claseId, { publicada: true }, "Publicar clase")}>Publicar</button>
          </span>
        )}
      </div>
    </section>
  );
}

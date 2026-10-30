"use client";
// Skills de la clase: escritas a mano o con «Crear con plantilla» (entrega 3; Cristian, 30 oct: la IA no las propone).
// Formato: SKILL.md (el alumno lo descarga), texto para pegar en Claude, o los dos.
import { useState } from "react";
import type { SkillEditor } from "@/lib/contenido/editor";
import { crearDesdePlantilla, esquemaPlantilla, type DatosPlantilla } from "@/lib/contenido/plantilla-skill";

const FORMATOS = { skill_md: "SKILL.md", texto: "Texto para pegar", ambos: "Los dos" } as const;
const PLANTILLA_VACIA: DatosPlantilla = { nombre: "", paraQue: "", cuando: "", pasos: "", ejemplo: "" };

// Pocos campos y la skill sale escrita (SKILL.md con su cabecera y el texto para pegar); luego se retoca a mano
function Plantilla({ alCrear, alCerrar }: { alCrear: (s: SkillEditor) => void; alCerrar: () => void }) {
  const [d, setD] = useState<DatosPlantilla>(PLANTILLA_VACIA);
  const [error, setError] = useState("");
  const campo = (k: keyof DatosPlantilla) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });
  const crear = () => {
    const r = esquemaPlantilla.safeParse(d);
    if (!r.success) return setError(r.error.issues[0]?.message ?? "Revisa los campos.");
    alCrear(crearDesdePlantilla(d));
  };
  return (
    <div className="ed-tarjeta">
      <div className="ed-tarjeta-cab"><span className="mono">Crear con plantilla</span><button type="button" className="btn-sec peque" onClick={alCerrar}>Cancelar</button></div>
      <label className="campo-ed">Nombre<input maxLength={80} placeholder="Por ejemplo: Revisar mi oferta" {...campo("nombre")} /></label>
      <label className="campo-ed">Para qué sirve<input maxLength={200} placeholder="Revisa una oferta de servicios de IA y propone cómo mejorarla" {...campo("paraQue")} /></label>
      <label className="campo-ed">Cuándo usarla («Úsala siempre que…»)<input maxLength={150} placeholder="el alumno pegue su oferta y pida revisarla" {...campo("cuando")} /></label>
      <label className="campo-ed">Pasos<textarea rows={5} placeholder="Un paso por línea" {...campo("pasos")} /><span className="ayuda-ed">Un paso por línea (como mucho 30).</span></label>
      <label className="campo-ed">Ejemplo (opcional)<textarea rows={3} maxLength={2000} {...campo("ejemplo")} /></label>
      {error && <p className="aviso-ed" role="alert">{error}</p>}
      <button type="button" className="btn peque" onClick={crear}>Crear la skill</button>
    </div>
  );
}

export function EditorSkills({ valor, alCambiar }: { valor: SkillEditor[]; alCambiar: (v: SkillEditor[]) => void }) {
  const [plantilla, setPlantilla] = useState(false);
  const cambiar = (i: number, s: Partial<SkillEditor>) => alCambiar(valor.map((x, j) => (j === i ? { ...x, ...s } : x)));
  return (
    <div className="ed-campos">
      {!valor.length && <p className="ayuda-ed">Sin skills: el bloque no sale en la clase.</p>}
      {valor.map((s, i) => (
        <div key={s.id ?? `nueva-${i}`} className="ed-tarjeta">
          <div className="ed-tarjeta-cab">
            <span className="mono">Skill {i + 1}</span>
            <button type="button" className="btn-sec peque" onClick={() => alCambiar(valor.filter((_, j) => j !== i))}>Quitar</button>
          </div>
          <div className="dos-c">
            <label className="campo-ed">Nombre<input value={s.nombre} maxLength={80} onChange={(e) => cambiar(i, { nombre: e.target.value })} /></label>
            <label className="campo-ed">Formato
              <select value={s.formato} onChange={(e) => cambiar(i, { formato: e.target.value as SkillEditor["formato"] })}>
                {Object.entries(FORMATOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
              </select>
            </label>
          </div>
          <label className="campo-ed">Descripción (opcional)<input value={s.descripcion ?? ""} maxLength={400} onChange={(e) => cambiar(i, { descripcion: e.target.value })} /></label>
          {s.formato !== "texto" && (
            <label className="campo-ed">SKILL.md<textarea rows={10} className="mono-ed" value={s.skill_md ?? ""} onChange={(e) => cambiar(i, { skill_md: e.target.value })} /></label>
          )}
          {s.formato !== "skill_md" && (
            <label className="campo-ed">Texto para pegar en Claude<textarea rows={6} value={s.texto_pegar ?? ""} onChange={(e) => cambiar(i, { texto_pegar: e.target.value })} /></label>
          )}
        </div>
      ))}
      {plantilla && <Plantilla alCerrar={() => setPlantilla(false)} alCrear={(s) => { alCambiar([...valor, s]); setPlantilla(false); }} />}
      {valor.length < 20 && !plantilla && (
        <span className="fila-botones">
          <button type="button" className="btn-sec peque" onClick={() => setPlantilla(true)}>Crear con plantilla</button>
          <button type="button" className="btn-sec peque" onClick={() => alCambiar([...valor, { nombre: "", descripcion: null, formato: "skill_md", skill_md: "", texto_pegar: null }])}>
            + Añadir skill
          </button>
        </span>
      )}
    </div>
  );
}

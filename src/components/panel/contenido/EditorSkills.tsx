"use client";
// Skills de la clase, escritas a mano (Cristian, 30 oct: la plantilla creadora llega en la entrega 3).
// Formato: SKILL.md (el alumno lo descarga), texto para pegar en Claude, o los dos.
import type { SkillEditor } from "@/lib/contenido/editor";

const FORMATOS = { skill_md: "SKILL.md", texto: "Texto para pegar", ambos: "Los dos" } as const;

export function EditorSkills({ valor, alCambiar }: { valor: SkillEditor[]; alCambiar: (v: SkillEditor[]) => void }) {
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
      {valor.length < 20 && (
        <button type="button" className="btn-sec peque" onClick={() => alCambiar([...valor, { nombre: "", descripcion: null, formato: "skill_md", skill_md: "", texto_pegar: null }])}>
          + Añadir skill
        </button>
      )}
    </div>
  );
}

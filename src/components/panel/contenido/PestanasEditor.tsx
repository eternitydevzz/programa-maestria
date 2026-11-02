"use client";
// Pestañas sencillas del editor de clase: Datos (se guarda al momento, con deshacer), Vídeo, los textos y Prompts.
import Link from "next/link";
import { useState } from "react";
import { destacarClase, type DatosEditor } from "@/lib/acciones/editor-clase";
import type { PromptClase } from "@/lib/clase/contenido";
import { buscarClase, moverClase, moverClasePaso } from "@/lib/contenido/arbol";
import { ESTADOS_PRODUCCION, NOMBRE_ESTADO } from "@/lib/contenido/editor";
import { SubirVideo } from "./SubirVideo";
import type { usePanel } from "./usePanel";

type Panel = ReturnType<typeof usePanel>;
type DatosClase = DatosEditor["clase"];

const TIPOS = { grabada: "Clase grabada", recurso: "Recurso", en_vivo: "En vivo" } as const;

// Datos (el título se cambia con clic en la cabecera del editor): mover, «Solo programa completo», estado de producción, tipo, activo y duración
export function PestanaDatos({ claseId, panel, datos, alCambiarDatos, alDestacar }: {
  claseId: string; panel: Panel; datos: DatosEditor; alCambiarDatos: (d: Partial<DatosClase>) => void; alDestacar: (esta: boolean) => void;
}) {
  const { lista } = panel;
  const o = buscarClase(lista, claseId);
  const [destino, setDestino] = useState("");
  const [activo, setActivo] = useState(datos.clase.activo ?? "");
  const [duracion, setDuracion] = useState(datos.clase.duracion ? String(datos.clase.duracion) : "");
  if (!o) return null;
  const { modulo: m, clase: c } = o;
  // «Destacar en Inicio» (entrega 4): solo el admin; se ve al momento y vuelve atrás si no se pudo guardar
  const destacar = () => {
    alDestacar(true);
    panel.guardar(() => destacarClase(claseId), () => alDestacar(false));
  };
  const mover = () => {
    const destinoMod = lista.find((x) => x.grupos.some((g) => g.id === destino));
    const grupo = destinoMod?.grupos.find((g) => g.id === destino);
    if (!destinoMod || !grupo) return;
    panel.aplicarEstructura(moverClase(lista, c.id, { grupo: destino, indice: grupo.clases.length }), [...new Set([m.id, destinoMod.id])], "Mover clase");
    setDestino("");
  };
  const guardarActivo = () => {
    const v = activo.trim() || null;
    if (v === datos.clase.activo) return;
    alCambiarDatos({ activo: v });
    panel.cambiarClase(claseId, { activo: v }, "Activo de la clase");
  };
  const guardarDuracion = () => {
    const n = duracion.trim() ? Number(duracion) : null;
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 600)) return setDuracion(datos.clase.duracion ? String(datos.clase.duracion) : "");
    if (n === datos.clase.duracion) return;
    alCambiarDatos({ duracion: n });
    panel.cambiarClase(claseId, { duracion: n }, "Duración de la clase");
  };

  return (
    <div className="ed-campos">
      <label className="casilla">
        <input type="checkbox" checked={c.soloCompleto} onChange={() => panel.cambiarClase(claseId, { soloCompleto: !c.soloCompleto }, "Solo programa completo")} />
        <span><b>Solo programa completo</b> · en el Club sale con 🔒 y abre el popup de subir de plan</span>
      </label>

      <div className="campo-ed">Estado de producción
        <div className="prod" role="group" aria-label="Estado de producción">
          {ESTADOS_PRODUCCION.map((e, i) => {
            const ahora = ESTADOS_PRODUCCION.indexOf(c.estadoProduccion as (typeof ESTADOS_PRODUCCION)[number]);
            return (
              <button key={e} type="button" aria-pressed={e === c.estadoProduccion} className={i < ahora ? "si" : e === c.estadoProduccion ? "ahora" : ""}
                onClick={() => e !== c.estadoProduccion && panel.cambiarClase(claseId, { estadoProduccion: e }, "Estado de producción")}>
                {NOMBRE_ESTADO[e]}
              </button>
            );
          })}
        </div>
        <span className="ayuda-ed">Es solo para el equipo. Lo que ve el alumno lo decide «Publicar».</span>
      </div>

      <div className="dos-c">
        <label className="campo-ed">Tipo
          <select value={datos.clase.tipo} onChange={(e) => { const tipo = e.target.value as keyof typeof TIPOS; alCambiarDatos({ tipo }); panel.cambiarClase(claseId, { tipo }, "Tipo de clase"); }}>
            {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
        <label className="campo-ed">Duración (minutos)
          <input type="number" inputMode="numeric" min={1} max={600} value={duracion} onChange={(e) => setDuracion(e.target.value)} onBlur={guardarDuracion}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        </label>
      </div>
      {datos.destacada.puede && (
        <div className="campo-ed">Inicio
          <span className="fila-botones">
            {datos.destacada.esta
              ? <span className="tipo verde">Clase destacada en Inicio</span>
              : <button type="button" className="btn-sec peque" onClick={destacar}>Destacar en Inicio</button>}
          </span>
          <span className="ayuda-ed">Sale en Inicio a los alumnos que la tienen abierta; a los demás, M01 · Clase 01.</span>
        </div>
      )}
      <label className="campo-ed">Activo que te llevas
        <input value={activo} maxLength={200} placeholder="Por ejemplo: tu stack de herramientas elegido" onChange={(e) => setActivo(e.target.value)} onBlur={guardarActivo}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      </label>

      <div className="campo-ed">Orden
        <div className="fila-botones">
          <button type="button" className="btn-sec peque" onClick={() => panel.aplicarEstructura(moverClasePaso(lista, c.id, -1), [m.id], "Mover clase")}>↑ Subir</button>
          <button type="button" className="btn-sec peque" onClick={() => panel.aplicarEstructura(moverClasePaso(lista, c.id, 1), [m.id], "Mover clase")}>↓ Bajar</button>
        </div>
      </div>
      <label className="campo-ed">Mover a…
        <span className="fila-botones">
          <select value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Elige módulo y grupo</option>
            {lista.filter((x) => x.grupos.length).map((x) => (
              <optgroup key={x.id} label={`${x.codigo} · ${x.titulo}`}>
                {x.grupos.map((g) => <option key={g.id} value={g.id} disabled={g.id === o.grupo.id}>{g.nombre}</option>)}
              </optgroup>
            ))}
          </select>
          <button type="button" className="btn peque" disabled={!destino} onClick={mover}>Mover</button>
        </span>
      </label>
      <p className="ayuda-ed">Al moverla, las clases se vuelven a numerar (01, 02…) y su dirección cambia. El progreso de los alumnos no se pierde.</p>
      <Link className="btn-sec peque" href={`/classroom/${m.slug}/${c.num}`}>Ver la clase en el Classroom →</Link>
    </div>
  );
}

export function PestanaVideo({ valor, titulo, alCambiar }: { valor: string; titulo: string; alCambiar: (v: string) => void }) {
  return (
    <div className="ed-campos">
      <SubirVideo titulo={titulo} alSubido={alCambiar} />
      <label className="campo-ed">ID del vídeo en Bunny Stream
        <input value={valor} maxLength={64} spellCheck={false} placeholder="Se rellena al subir, o pega aquí el ID" onChange={(e) => alCambiar(e.target.value)} />
      </label>
      <p className="ayuda-ed">Vacío = en la clase sale «Vídeo pendiente de subir». Para probarlo, guarda y abre la clase con «Ver como alumno».</p>
    </div>
  );
}

export function PestanaTexto({ etiqueta, ayuda, valor, filas, mono, alCambiar }: { etiqueta: string; ayuda: string; valor: string; filas: number; mono?: boolean; alCambiar: (v: string) => void }) {
  return (
    <label className="campo-ed">{etiqueta}
      <textarea rows={filas} className={mono ? "mono-ed" : undefined} value={valor} onChange={(e) => alCambiar(e.target.value)} />
      <span className="ayuda-ed">{ayuda}</span>
    </label>
  );
}

// Prompts: título + texto; los [HUECOS] entre corchetes salen en amarillo en la clase
export function PestanaPrompts({ valor, alCambiar }: { valor: PromptClase[]; alCambiar: (v: PromptClase[]) => void }) {
  const cambiar = (i: number, p: Partial<PromptClase>) => alCambiar(valor.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const mover = (i: number, paso: -1 | 1) => {
    const j = i + paso;
    if (j < 0 || j >= valor.length) return;
    const n = [...valor];
    [n[i], n[j]] = [n[j], n[i]];
    alCambiar(n);
  };
  return (
    <div className="ed-campos">
      {!valor.length && <p className="ayuda-ed">Sin prompts: el bloque no sale en la clase.</p>}
      {valor.map((p, i) => (
        <div key={i} className="ed-tarjeta">
          <div className="ed-tarjeta-cab">
            <span className="mono">Prompt {i + 1}</span>
            <span className="fila-botones">
              <button type="button" className="btn-sec peque" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
              <button type="button" className="btn-sec peque" disabled={i === valor.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              <button type="button" className="btn-sec peque" onClick={() => alCambiar(valor.filter((_, j) => j !== i))}>Quitar</button>
            </span>
          </div>
          <label className="campo-ed">Título<input value={p.titulo} maxLength={100} onChange={(e) => cambiar(i, { titulo: e.target.value })} /></label>
          <label className="campo-ed">Texto<textarea rows={6} value={p.texto} maxLength={8000} onChange={(e) => cambiar(i, { texto: e.target.value })} /></label>
        </div>
      ))}
      {valor.length < 20 && <button type="button" className="btn-sec peque" onClick={() => alCambiar([...valor, { titulo: "", texto: "" }])}>+ Añadir prompt</button>}
      <p className="ayuda-ed">Escribe entre [CORCHETES] lo que el alumno tiene que cambiar: sale en amarillo.</p>
    </div>
  );
}

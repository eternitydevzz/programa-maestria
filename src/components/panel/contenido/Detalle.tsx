"use client";
// Panel de la derecha del árbol (§8.4): ajustes del módulo elegido o datos básicos de la clase elegida.
// El editor de la clase por pestañas llega en la entrega 2 de la Fase 3.
import Link from "next/link";
import { useState } from "react";
import { buscarClase, moverClase, moverClasePaso, type ModuloArbol } from "@/lib/contenido/arbol";
import { textoDesbloqueo, type Seleccion } from "./Arbol";
import { TextoEditable } from "./TextoEditable";
import type { usePanel } from "./usePanel";

type Panel = ReturnType<typeof usePanel>;

// Número de semana: se guarda al salir del campo o con Intro, solo si es válido (1–104)
export function CampoSemana({ valor, etiqueta, alGuardar }: { valor: number; etiqueta: string; alGuardar: (n: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  const [previo, setPrevio] = useState(valor);
  if (previo !== valor) { setPrevio(valor); setTexto(String(valor)); } // otro cambio (deshacer, la tabla) lo actualiza
  const guardar = () => {
    const n = Number(texto);
    if (Number.isInteger(n) && n >= 1 && n <= 104) { if (n !== valor) alGuardar(n); }
    else setTexto(String(valor));
  };
  return (
    <input
      type="number" inputMode="numeric" min={1} max={104} aria-label={etiqueta} value={texto}
      onChange={(e) => setTexto(e.target.value)} onBlur={guardar}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

function DetalleModulo({ m, panel }: { m: ModuloArbol; panel: Panel }) {
  const nClases = m.grupos.reduce((n, g) => n + g.clases.length, 0);
  const porFecha = m.desbloqueoFecha !== null;
  const hoy = new Date().toISOString().slice(0, 10);
  return (
    <section className="editor glass" aria-label={`Ajustes de ${m.titulo}`}>
      <div>
        <span className="mono">{m.codigo} · {nClases} clases · {textoDesbloqueo(m)}</span>
        <TextoEditable como="h2" className="titulo-ed" etiqueta="Título del módulo" valor={m.titulo} alGuardar={(t) => panel.cambiarModulo(m.id, { titulo: t }, "Renombrar módulo")} />
      </div>

      <label className="casilla">
        <input type="checkbox" checked={!m.oculto} onChange={() => panel.cambiarModulo(m.id, { oculto: !m.oculto }, m.oculto ? "Mostrar módulo" : "Ocultar módulo")} />
        <span><b>Visible para los alumnos</b> · si lo ocultas, desaparece del Classroom (las clases y el progreso no se borran)</span>
      </label>

      <fieldset className="grupo-campos">
        <legend>Planes que lo ven</legend>
        <label className="casilla"><input type="checkbox" checked={m.enMembresia} onChange={() => panel.cambiarModulo(m.id, { enMembresia: !m.enMembresia }, "Planes del módulo")} /><span>Club Código Maestria</span></label>
        <label className="casilla"><input type="checkbox" checked={m.enCompleto} onChange={() => panel.cambiarModulo(m.id, { enCompleto: !m.enCompleto }, "Planes del módulo")} /><span>Programa completo</span></label>
        {!m.enMembresia && !m.enCompleto && <p className="aviso-ed">Así no lo ve ningún alumno.</p>}
      </fieldset>

      <fieldset className="grupo-campos">
        <legend>Cuándo se abre</legend>
        <div className="seg" role="group" aria-label="Forma de desbloqueo">
          <button type="button" aria-pressed={!porFecha} onClick={() => porFecha && panel.cambiarModulo(m.id, { desbloqueoFecha: null }, "Desbloqueo por semanas")}>Por semanas</button>
          <button type="button" aria-pressed={porFecha} onClick={() => !porFecha && panel.cambiarModulo(m.id, { desbloqueoFecha: hoy }, "Desbloqueo en una fecha")}>En una fecha</button>
        </div>
        {porFecha ? (
          <label className="campo-ed">Se abre para todos el día
            <input type="date" value={m.desbloqueoFecha ?? ""} onChange={(e) => e.target.value && panel.cambiarModulo(m.id, { desbloqueoFecha: e.target.value }, "Fecha de desbloqueo")} />
          </label>
        ) : (
          <div className="dos-c">
            <label className="campo-ed">Club: semana<CampoSemana etiqueta="Semana del Club" valor={m.dripMembresia} alGuardar={(n) => panel.cambiarModulo(m.id, { dripMembresia: n }, "Drip del Club")} /></label>
            <label className="campo-ed">Completo: semana<CampoSemana etiqueta="Semana del completo" valor={m.dripCompleto} alGuardar={(n) => panel.cambiarModulo(m.id, { dripCompleto: n }, "Drip del completo")} /></label>
          </div>
        )}
        <p className="ayuda-ed">La semana 1 es la del alta del alumno: se abre ese mismo día. La semana 2, a los 7 días.</p>
      </fieldset>

      {!m.esBonus && <Link className="btn-sec peque" href={`/classroom/${m.slug}`}>Ver en el Classroom →</Link>}
    </section>
  );
}

function DetalleClase({ claseId, panel }: { claseId: string; panel: Panel }) {
  const { lista } = panel;
  const o = buscarClase(lista, claseId);
  const [destino, setDestino] = useState("");
  if (!o) return null;
  const { modulo: m, clase: c } = o;
  const mover = () => {
    const destinoMod = lista.find((x) => x.grupos.some((g) => g.id === destino));
    const grupo = destinoMod?.grupos.find((g) => g.id === destino);
    if (!destinoMod || !grupo) return;
    panel.aplicarEstructura(moverClase(lista, c.id, { grupo: destino, indice: grupo.clases.length }), [...new Set([m.id, destinoMod.id])], "Mover clase");
    setDestino("");
  };
  return (
    <section className="editor glass" aria-label={`Datos de ${c.titulo}`}>
      <div>
        <span className="mono">{m.codigo} · {m.titulo} · Clase {c.num}</span>
        <TextoEditable como="h2" className="titulo-ed" etiqueta="Título de la clase" valor={c.titulo} alGuardar={(t) => panel.cambiarTituloClase(c.id, t)} />
      </div>
      <div className="fila-botones">
        <button type="button" className="btn-sec peque" onClick={() => panel.aplicarEstructura(moverClasePaso(lista, c.id, -1), [m.id], "Mover clase")}>↑ Subir</button>
        <button type="button" className="btn-sec peque" onClick={() => panel.aplicarEstructura(moverClasePaso(lista, c.id, 1), [m.id], "Mover clase")}>↓ Bajar</button>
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
      <Link className="btn-sec peque" href={`/classroom/${m.slug}/${c.num}`}>Ver la clase →</Link>
      <p className="ayuda-ed">El editor de la clase por pestañas (vídeo, transcripción, Generar con IA…) llega en la entrega 2.</p>
    </section>
  );
}

export function Detalle({ seleccion, panel }: { seleccion: Seleccion; panel: Panel }) {
  if (seleccion?.tipo === "modulo") {
    const m = panel.lista.find((x) => x.id === seleccion.id);
    if (m) return <DetalleModulo key={m.id} m={m} panel={panel} />;
  }
  if (seleccion?.tipo === "clase") return <DetalleClase key={seleccion.id} claseId={seleccion.id} panel={panel} />;
  return (
    <section className="editor glass vacio-ed">
      <h2>Elige un módulo o una clase</h2>
      <p>Arrastra para cambiar el orden o mover clases de módulo (en el móvil, con ↑ ↓). Haz clic en un nombre para cambiarlo. Todo se guarda solo y se puede deshacer.</p>
    </section>
  );
}

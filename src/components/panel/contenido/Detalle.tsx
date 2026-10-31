"use client";
// Panel de la derecha del árbol (§8.4): ajustes del módulo elegido o el editor de la clase elegida (pestañas).
import Link from "next/link";
import { useState } from "react";
import type { ModuloArbol } from "@/lib/contenido/arbol";
import { textoDesbloqueo, type Seleccion } from "./Arbol";
import { EditorClase } from "./EditorClase";
import { TextoEditable } from "./TextoEditable";
import type { usePanel } from "./usePanel";
import { hoyNY } from "@/lib/horario";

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

// «Publicar módulo completo» (entrega 4; Cristian, 30 oct): el módulo y todas sus clases en borrador, con
// confirmación («Se publican N clases») y «Deshacer» arriba. Mismo patrón que «Sí, borrar» de Archivos.
function PublicarModulo({ m, panel }: { m: ModuloArbol; panel: Panel }) {
  const [confirmar, setConfirmar] = useState(false);
  const enBorrador = m.grupos.reduce((n, g) => n + g.clases.filter((c) => c.estado === "borrador").length, 0);
  const moduloBorrador = m.estado === "borrador";
  if (!enBorrador && !moduloBorrador)
    return <div className="campo-ed">Publicación<span className="fila-botones"><span className="tipo verde">Todo publicado</span></span></div>;
  const clases = `${enBorrador} ${enBorrador === 1 ? "clase" : "clases"}`;
  const aviso = !enBorrador ? "Se publica el módulo." : `Se ${enBorrador === 1 && !moduloBorrador ? "publica" : "publican"} ${clases}${moduloBorrador ? " y el módulo" : ""}.`;
  return (
    <div className="campo-ed">Publicación
      <span className="fila-botones">
        {moduloBorrador && <span className="tipo naranja">Módulo en borrador</span>}
        {enBorrador > 0 && <span className="tipo naranja">{clases} en borrador</span>}
      </span>
      {confirmar ? (
        <span className="fila-botones">
          <span className="ayuda-ed">{aviso} Se puede deshacer.</span>
          <button type="button" className="btn peque" onClick={() => { panel.publicarModulo(m.id); setConfirmar(false); }}>Sí, publicar</button>
          <button type="button" className="btn-sec peque" onClick={() => setConfirmar(false)}>No</button>
        </span>
      ) : (
        <span className="fila-botones">
          <button type="button" className="btn peque" onClick={() => setConfirmar(true)}>Publicar módulo completo</button>
          <span className="ayuda-ed">Los alumnos lo ven cuando se les abre el módulo.</span>
        </span>
      )}
    </div>
  );
}

function DetalleModulo({ m, panel }: { m: ModuloArbol; panel: Panel }) {
  const nClases = m.grupos.reduce((n, g) => n + g.clases.length, 0);
  const porFecha = m.desbloqueoFecha !== null;
  const hoy = hoyNY();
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

      {!m.esBonus && <PublicarModulo m={m} panel={panel} />}

      {!m.esBonus && <Link className="btn-sec peque" href={`/classroom/${m.slug}`}>Ver en el Classroom →</Link>}
    </section>
  );
}

export function Detalle({ seleccion, panel }: { seleccion: Seleccion; panel: Panel }) {
  if (seleccion?.tipo === "modulo") {
    const m = panel.lista.find((x) => x.id === seleccion.id);
    if (m) return <DetalleModulo key={m.id} m={m} panel={panel} />;
  }
  if (seleccion?.tipo === "clase") return <EditorClase key={seleccion.id} claseId={seleccion.id} panel={panel} />;
  return (
    <section className="editor glass vacio-ed">
      <h2>Elige un módulo o una clase</h2>
      <p>Arrastra para cambiar el orden o mover clases de módulo (en el móvil, con ↑ ↓). Haz clic en un nombre para cambiarlo. Todo se guarda solo y se puede deshacer.</p>
    </section>
  );
}

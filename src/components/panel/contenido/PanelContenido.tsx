"use client";
// Panel → Contenido (Fase 3 · entrega 1, maqueta panel-contenido.html): árbol + ajustes, y la vista «Drip».
// «Guardado ✓» y «↶ Deshacer» arriba, como la maqueta. Con ?modulo=<id> (el «Editar» del engranaje del Classroom)
// se abre con ese módulo elegido.
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { FiltroArbol, ModuloArbol } from "@/lib/contenido/arbol";
import { Arbol, type Seleccion } from "./Arbol";
import { Detalle } from "./Detalle";
import { TablaDrip } from "./TablaDrip";
import { usePanel, type EstadoGuardado } from "./usePanel";

function Estado({ e }: { e: EstadoGuardado }) {
  if (e.tipo === "guardando") return <span className="tipo gris" role="status">Guardando…</span>;
  if (e.tipo === "guardado") return <span className="tipo verde" role="status">Guardado ✓</span>;
  if (e.tipo === "error") return <span className="tipo rojo" role="alert">{e.mensaje}</span>;
  return null;
}

// Por debajo de 1100 px el panel de ajustes va debajo del árbol (una columna): al elegir algo, se baja hasta él
const ESTRECHO = "(max-width: 1100px)";
function verAjustes() {
  if (!matchMedia(ESTRECHO).matches) return;
  setTimeout(() => document.getElementById("pc-ajustes")?.scrollIntoView({ block: "start" }), 60);
}

export function PanelContenido({ inicial, moduloInicial }: { inicial: ModuloArbol[]; moduloInicial?: string | null }) {
  const panel = usePanel(inicial);
  const elegido = moduloInicial && inicial.some((m) => m.id === moduloInicial) ? moduloInicial : null;
  const [vista, setVista] = useState<"arbol" | "drip">("arbol");
  const [abierto, setAbierto] = useState<string | null>(elegido);
  const [seleccion, setSeleccion] = useState<Seleccion>(elegido ? { tipo: "modulo", id: elegido } : null);
  const [filtro, setFiltro] = useState<FiltroArbol>("todo");
  const ultimo = panel.pila[panel.pila.length - 1];

  return (
    <div className="pcont">
      {/* Rebranding (Cristian, 5 dic; maqueta panel-contenido-v2.html): la portada compacta del Panel con las acciones */}
      <section className="pd-lienzo portada-d pd-entra con-derecha">
        <div className="pd-aurora" aria-hidden="true"><i /><i /><i /></div><div className="pd-rejilla" aria-hidden="true" />
        <div className="pdd-texto">
          <span className="pd-etiqueta">Panel</span>
          <h1 className="pd-titular">Contenido</h1>
          <p className="pd-sub">Arrastra para cambiar el orden o mover clases de módulo. Todo se guarda solo y se puede deshacer.</p>
        </div>
        <div className="pdd-derecha acciones-pc">
          <Estado e={panel.estado} />
          <button type="button" className="btn-sec peque" disabled={!ultimo} onClick={panel.deshacer} title={ultimo ? `Deshacer: ${ultimo.etiqueta}` : "Nada que deshacer"}>
            <Icon nombre="deshacer" /> Deshacer
          </button>
          <div className="seg" role="group" aria-label="Vista">
            <button type="button" aria-pressed={vista === "arbol"} onClick={() => setVista("arbol")}>Árbol</button>
            <button type="button" aria-pressed={vista === "drip"} onClick={() => setVista("drip")}>Drip</button>
          </div>
        </div>
      </section>

      {vista === "drip" ? (
        <TablaDrip panel={panel} />
      ) : (
        <div className="dos-col">
          <Arbol
            panel={panel}
            abierto={abierto}
            seleccion={seleccion}
            onModulo={(id) => { setAbierto((a) => (a === id ? null : id)); setSeleccion({ tipo: "modulo", id }); verAjustes(); }}
            onClase={(id) => { setSeleccion({ tipo: "clase", id }); verAjustes(); }}
            filtro={filtro}
            onFiltro={setFiltro}
          />
          <div id="pc-ajustes" className="pc-ajustes">
            {seleccion && (
              <button type="button" className="btn-sec peque solo-estrecho" onClick={() => document.querySelector(".pcont .arbol")?.scrollIntoView({ block: "start" })}>
                ↑ Volver al árbol
              </button>
            )}
            <Detalle seleccion={seleccion} panel={panel} />
          </div>
        </div>
      )}
    </div>
  );
}

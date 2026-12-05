"use client";
// Árbol Módulo → Grupo → Clase (§8.4, maqueta panel-contenido.html). Arrastrar en escritorio (arrastre nativo del
// navegador); en móvil y con teclado, botones ↑ ↓ («Mover a…» está en el panel de la derecha). Arriba, los filtros
// «Todo / Sin vídeo / Borradores» de la maqueta (entrega 4): con uno puesto no se arrastra ni se mueve (Cristian, 30 oct).
import { useRef, useState, type DragEvent } from "react";
import { Icon } from "@/components/Icon";
import { Chip, Chips } from "@/components/ui/Chips";
import { buscarClase, contarFiltros, filtrarArbol, moverClase, moverClasePaso, type FiltroArbol, type ModuloArbol } from "@/lib/contenido/arbol";
import { TextoEditable } from "./TextoEditable";
import type { usePanel } from "./usePanel";

export type Seleccion = { tipo: "modulo" | "clase"; id: string } | null;
type Panel = ReturnType<typeof usePanel>;
type Arrastre = { tipo: "modulo" | "clase"; id: string } | null;

export const PRODUCCION: Record<string, [string, string]> = {
  pendiente: ["Pendiente", "gris"], en_guion: ["En guion", "gris"], agendada: ["Agendada", "gris"],
  grabada: ["Grabada", "gris"], en_edicion: ["En edición", "naranja"], publicada: ["Publicada", "verde"],
};

const fechaCorta = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
export function textoDesbloqueo(m: ModuloArbol) {
  if (m.desbloqueoFecha) return `abre ${fechaCorta(m.desbloqueoFecha)}`;
  return m.dripMembresia === m.dripCompleto ? `sem. ${m.dripMembresia}` : `sem. ${m.dripMembresia}/${m.dripCompleto}`;
}

type Props = {
  panel: Panel; abierto: string | null; seleccion: Seleccion; onModulo: (id: string) => void; onClase: (id: string) => void;
  filtro: FiltroArbol; onFiltro: (f: FiltroArbol) => void;
};

export function Arbol({ panel, abierto, seleccion, onModulo, onClase, filtro, onFiltro }: Props) {
  const { lista } = panel;
  const filtrado = filtro !== "todo";
  const vista = filtrarArbol(lista, filtro);
  const cuenta = contarFiltros(lista);
  const arrastre = useRef<Arrastre>(null);
  const [sobre, setSobre] = useState<string | null>(null);

  const empezar = (a: NonNullable<Arrastre>) => (e: DragEvent) => {
    arrastre.current = a;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", `${a.tipo}:${a.id}`);
  };
  const terminar = () => { arrastre.current = null; setSobre(null); };
  const permitir = (destino: string, acepta: (a: NonNullable<Arrastre>) => boolean) => (e: DragEvent) => {
    const a = arrastre.current;
    if (!a || !acepta(a)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (sobre !== destino) setSobre(destino);
  };

  // Clase soltada en un sitio: grupo de destino y posición (contada sin la clase que se mueve)
  const moverClaseA = (claseId: string, grupo: string, indice: number) => {
    const origen = buscarClase(lista, claseId);
    const destino = lista.find((m) => m.grupos.some((g) => g.id === grupo));
    if (!origen || !destino) return;
    panel.aplicarEstructura(moverClase(lista, claseId, { grupo, indice }), [...new Set([origen.modulo.id, destino.id])], "Mover clase");
  };
  const pasoClase = (claseId: string, paso: -1 | 1) => {
    const o = buscarClase(lista, claseId);
    if (o) panel.aplicarEstructura(moverClasePaso(lista, claseId, paso), [o.modulo.id], "Mover clase");
  };

  const soltarEnModulo = (m: ModuloArbol) => (e: DragEvent) => {
    e.preventDefault();
    const a = arrastre.current;
    terminar();
    if (!a) return;
    if (a.tipo === "modulo") panel.reordenarModulo(a.id, lista.filter((x) => x.id !== a.id).findIndex((x) => x.id === m.id));
    else if (m.grupos.length) {
      const ultimo = m.grupos[m.grupos.length - 1];
      moverClaseA(a.id, ultimo.id, ultimo.clases.filter((c) => c.id !== a.id).length);
    }
  };

  return (
    <div className="arbol glass" onDragEnd={terminar}>
      <Chips etiqueta="Filtrar clases">
        <Chip activo={filtro === "todo"} onClick={() => onFiltro("todo")}>Todo</Chip>
        <Chip activo={filtro === "sin_video"} contador={cuenta.sinVideo} onClick={() => onFiltro("sin_video")}>Sin vídeo</Chip>
        <Chip activo={filtro === "borradores"} contador={cuenta.borradores} onClick={() => onFiltro("borradores")}>Borradores</Chip>
      </Chips>
      {filtrado && <p className="ayuda-ed">{vista.length ? "Con un filtro puesto no se puede arrastrar ni cambiar el orden." : "No hay ninguna clase así."}</p>}
      {vista.map((m, i) => {
        const abiertoAqui = filtrado || abierto === m.id;
        const marcado = seleccion?.tipo === "modulo" && seleccion.id === m.id;
        const nClases = m.grupos.reduce((n, g) => n + g.clases.length, 0);
        const publicadas = m.grupos.reduce((n, g) => n + g.clases.filter((c) => c.estado !== "borrador").length, 0);
        return (
          <div key={m.id}>
            <div
              className={["pc-mod", abiertoAqui && "abierto", marcado && "si", sobre === m.id && "sobre", m.oculto && "oculto"].filter(Boolean).join(" ")}
              draggable={!filtrado}
              onDragStart={empezar({ tipo: "modulo", id: m.id })}
              onDragOver={permitir(m.id, (a) => a.tipo === "modulo" ? a.id !== m.id : m.grupos.length > 0)}
              onDragLeave={() => sobre === m.id && setSobre(null)}
              onDrop={soltarEnModulo(m)}
            >
              <span className="asa" aria-hidden="true">⋮⋮</span>
              <span className="cod">{m.codigo}</span>
              <button type="button" className="nombre" aria-expanded={abiertoAqui} onClick={() => onModulo(m.id)}>
                {m.titulo}
                {!nClases && !m.esBonus && <span className="vacio-mod"> · sin clases</span>}
                {m.esBonus && <span className="vacio-mod"> · bonus</span>}
                {nClases > 0 && (
                  <span className="pc-avance"><i><b style={{ width: `${Math.round((100 * publicadas) / nClases)}%` }} /></i>{publicadas} de {nClases} publicadas</span>
                )}
              </button>
              <span className="sem" title="Club / Completo">{textoDesbloqueo(m)}</span>
              <span className="mover">
                <button type="button" aria-label={`Subir ${m.titulo}`} disabled={filtrado || i === 0} onClick={() => panel.reordenarModulo(m.id, i - 1)}>↑</button>
                <button type="button" aria-label={`Bajar ${m.titulo}`} disabled={filtrado || i === lista.length - 1} onClick={() => panel.reordenarModulo(m.id, i + 1)}>↓</button>
              </span>
              <button
                type="button" role="switch" className="sw" aria-checked={!m.oculto}
                aria-label={`${m.titulo}: ${m.oculto ? "oculto para los alumnos" : "visible para los alumnos"}`}
                title={m.oculto ? "Oculto: los alumnos no lo ven" : "Visible para los alumnos"}
                onClick={() => panel.cambiarModulo(m.id, { oculto: !m.oculto }, m.oculto ? "Mostrar módulo" : "Ocultar módulo")}
              />
            </div>

            {abiertoAqui && (
              <div className="clases-arbol">
                {!m.grupos.length && <p className="vacio">Este módulo aún no tiene clases.</p>}
                {m.grupos.map((g) => (
                  <div key={g.id}>
                    <div
                      className={["pc-g", sobre === g.id && "sobre"].filter(Boolean).join(" ")}
                      onDragOver={permitir(g.id, (a) => a.tipo === "clase")}
                      onDrop={(e) => { e.preventDefault(); const a = arrastre.current; terminar(); if (a?.tipo === "clase") moverClaseA(a.id, g.id, g.clases.filter((c) => c.id !== a.id).length); }}
                    >
                      <TextoEditable valor={g.nombre} etiqueta="Nombre del grupo" alGuardar={(n) => panel.cambiarNombreGrupo(g.id, n)} />
                    </div>
                    {g.clases.map((c) => {
                      const [txt, color] = c.estado === "borrador" ? ["Borrador", "naranja"] : (PRODUCCION[c.estadoProduccion] ?? ["—", "gris"]);
                      return (
                        <div
                          key={c.id}
                          className={["pc-cl", seleccion?.tipo === "clase" && seleccion.id === c.id && "si", sobre === c.id && "sobre"].filter(Boolean).join(" ")}
                          draggable={!filtrado}
                          onDragStart={(e) => { e.stopPropagation(); empezar({ tipo: "clase", id: c.id })(e); }}
                          onDragOver={permitir(c.id, (a) => a.tipo === "clase" && a.id !== c.id)}
                          onDrop={(e) => {
                            e.preventDefault(); e.stopPropagation();
                            const a = arrastre.current; terminar();
                            if (a?.tipo === "clase") moverClaseA(a.id, g.id, g.clases.filter((x) => x.id !== a.id).findIndex((x) => x.id === c.id));
                          }}
                        >
                          <span className="asa" aria-hidden="true">⋮⋮</span>
                          <button type="button" className="nombre" onClick={() => onClase(c.id)}>{c.num} · {c.titulo}</button>
                          {c.soloCompleto && <span className="pc-completo" title="Solo programa completo" aria-label="Solo programa completo" role="img"><Icon nombre="candado" /></span>}
                          <span className={`tipo est ${color}`}>{txt}</span>
                          <span className="mover">
                            <button type="button" aria-label={`Subir ${c.titulo}`} disabled={filtrado} onClick={() => pasoClase(c.id, -1)}>↑</button>
                            <button type="button" aria-label={`Bajar ${c.titulo}`} disabled={filtrado} onClick={() => pasoClase(c.id, 1)}>↓</button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

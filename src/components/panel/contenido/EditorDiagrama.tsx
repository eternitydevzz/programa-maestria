"use client";
// Diagrama (decidido con Cristian, 30 oct): una lista de recuadros y otra de flechas, sin arrastrar cajas, con la
// vista previa del diagrama de verdad de la clase (DiagramaClase, envuelto en .z-clase para que lleve su CSS).
import { DiagramaClase } from "@/components/clase/VistaClase";
import type { Diagrama } from "@/lib/clase/contenido";
import { diagramaValido } from "@/lib/contenido/editor";

type Nodo = Diagrama["nodos"][number];
const TIPOS = { inicio: "Inicio", paso: "Paso", decision: "Decisión", fin: "Fin" } as const;

const nuevoId = (d: Diagrama) => `n${Math.max(0, ...d.nodos.map((n) => Number(n.id.replace(/\D/g, "")) || 0)) + 1}`;

export function EditorDiagrama({ valor, alCambiar }: { valor: Diagrama | null; alCambiar: (d: Diagrama | null) => void }) {
  if (!valor)
    return (
      <div className="ed-campos">
        <p className="ayuda-ed">Sin diagrama: el bloque no sale en la clase.</p>
        <button type="button" className="btn-sec peque" onClick={() => alCambiar({
          nodos: [{ id: "n1", titulo: "Empiezas aquí", tipo: "inicio" }, { id: "n2", titulo: "Resultado", tipo: "fin" }],
          flechas: [{ de: "n1", a: "n2" }],
        })}>+ Crear diagrama</button>
      </div>
    );

  const d = valor;
  const ponerNodo = (i: number, n: Partial<Nodo>) => alCambiar({ ...d, nodos: d.nodos.map((x, j) => (j === i ? { ...x, ...n } : x)) });
  const quitarNodo = (id: string) => alCambiar({ nodos: d.nodos.filter((n) => n.id !== id), flechas: d.flechas.filter((f) => f.de !== id && f.a !== id) });
  const ponerFlecha = (i: number, f: Partial<Diagrama["flechas"][number]>) => alCambiar({ ...d, flechas: d.flechas.map((x, j) => (j === i ? { ...x, ...f } : x)) });
  const comprobado = diagramaValido.safeParse(d);
  const nombre = (id: string) => d.nodos.find((n) => n.id === id)?.titulo || id;

  return (
    <div className="ed-campos">
      <div className="grupo-campos" role="group" aria-label="Recuadros">
        <b className="leyenda-ed">Recuadros ({d.nodos.length} de 12)</b>
        {d.nodos.map((n, i) => (
          <div key={n.id} className="ed-tarjeta">
            <div className="dos-c">
              <label className="campo-ed">Título<input value={n.titulo} maxLength={80} onChange={(e) => ponerNodo(i, { titulo: e.target.value })} /></label>
              <label className="campo-ed">Tipo
                <select value={n.tipo ?? "paso"} onChange={(e) => ponerNodo(i, { tipo: e.target.value as Nodo["tipo"] })}>
                  {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                </select>
              </label>
            </div>
            <label className="campo-ed">Detalle (sale al pulsar el recuadro)
              <input value={n.detalle ?? ""} maxLength={400} onChange={(e) => ponerNodo(i, { detalle: e.target.value || undefined })} />
            </label>
            <button type="button" className="btn-sec peque" disabled={d.nodos.length <= 2} onClick={() => quitarNodo(n.id)}>Quitar recuadro</button>
          </div>
        ))}
        {d.nodos.length < 12 && <button type="button" className="btn-sec peque" onClick={() => alCambiar({ ...d, nodos: [...d.nodos, { id: nuevoId(d), titulo: "Nuevo paso", tipo: "paso" }] })}>+ Añadir recuadro</button>}
      </div>

      <div className="grupo-campos" role="group" aria-label="Flechas">
        <b className="leyenda-ed">Flechas ({d.flechas.length} de 20)</b>
        {d.flechas.map((f, i) => (
          <div key={i} className="ed-flecha">
            <select aria-label="Desde" value={f.de} onChange={(e) => ponerFlecha(i, { de: e.target.value })}>
              {d.nodos.map((n) => <option key={n.id} value={n.id}>{nombre(n.id)}</option>)}
            </select>
            <span aria-hidden="true">→</span>
            <select aria-label="Hasta" value={f.a} onChange={(e) => ponerFlecha(i, { a: e.target.value })}>
              {d.nodos.map((n) => <option key={n.id} value={n.id}>{nombre(n.id)}</option>)}
            </select>
            <button type="button" className="btn-sec peque" onClick={() => alCambiar({ ...d, flechas: d.flechas.filter((_, j) => j !== i) })}>Quitar</button>
          </div>
        ))}
        {d.flechas.length < 20 && <button type="button" className="btn-sec peque" onClick={() => alCambiar({ ...d, flechas: [...d.flechas, { de: d.nodos[0].id, a: d.nodos[d.nodos.length - 1].id }] })}>+ Añadir flecha</button>}
      </div>

      <div className="campo-ed">Vista previa
        {comprobado.success ? (
          <div className="z-clase"><div className="ed-vista-diagrama"><DiagramaClase key={JSON.stringify(d)} d={d} /></div></div>
        ) : (
          <p className="aviso-ed">{comprobado.error.issues[0]?.message ?? "Al diagrama le falta algo."}</p>
        )}
      </div>
      <button type="button" className="btn-sec peque" onClick={() => alCambiar(null)}>Quitar el diagrama de la clase</button>
    </div>
  );
}

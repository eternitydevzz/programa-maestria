// Pruebas de la Fase 3 sin base de datos: mover módulos y clases en el árbol del panel de contenido.
import { describe, expect, it } from "vitest";
import { estructuraDe, moverClase, moverClasePaso, moverModulo, type ModuloArbol } from "../contenido/arbol";

const clase = (id: string, num: string) => ({ id, num, titulo: `Clase ${id}`, estado: "publicada", estadoProduccion: "pendiente", soloCompleto: false, version: "v" });
const arbol = (): ModuloArbol[] => [
  { id: "A", codigo: "M01", titulo: "A", version: "v", oculto: false, enMembresia: true, enCompleto: true, dripMembresia: 1, dripCompleto: 1, desbloqueoFecha: null, esBonus: false, slug: "a",
    grupos: [{ id: "A1", nombre: "Intro", clases: [clase("a1", "01"), clase("a2", "02")] }, { id: "A2", nombre: "Cierre", clases: [clase("a3", "03")] }] },
  { id: "B", codigo: "M02", titulo: "B", version: "v", oculto: false, enMembresia: true, enCompleto: true, dripMembresia: 2, dripCompleto: 2, desbloqueoFecha: null, esBonus: false, slug: "b",
    grupos: [{ id: "B1", nombre: "Único", clases: [clase("b1", "01")] }] },
  { id: "C", codigo: "M03", titulo: "C (vacío)", version: "v", oculto: false, enMembresia: true, enCompleto: true, dripMembresia: 3, dripCompleto: 3, desbloqueoFecha: null, esBonus: false, slug: "c", grupos: [] },
];
const ids = (m: ModuloArbol) => m.grupos.map((g) => `${g.id}:${g.clases.map((c) => c.id).join(",")}`);

describe("mover módulos", () => {
  it("cambia el orden sin tocar la lista original", () => {
    const a = arbol();
    const r = moverModulo(a, "C", 0);
    expect(r.map((m) => m.id)).toEqual(["C", "A", "B"]);
    expect(a.map((m) => m.id)).toEqual(["A", "B", "C"]);
  });
  it("una posición fuera de rango se queda en el borde y un id que no existe no cambia nada", () => {
    expect(moverModulo(arbol(), "A", 99).map((m) => m.id)).toEqual(["B", "C", "A"]);
    expect(moverModulo(arbol(), "X", 0).map((m) => m.id)).toEqual(["A", "B", "C"]);
  });
});

describe("mover clases", () => {
  it("dentro del mismo grupo", () => {
    const r = moverClase(arbol(), "a2", { grupo: "A1", indice: 0 });
    expect(ids(r[0])).toEqual(["A1:a2,a1", "A2:a3"]);
  });
  it("a otro grupo del mismo módulo", () => {
    const r = moverClase(arbol(), "a1", { grupo: "A2", indice: 1 });
    expect(ids(r[0])).toEqual(["A1:a2", "A2:a3,a1"]);
  });
  it("a otro módulo: sale del de origen y entra en el de destino", () => {
    const r = moverClase(arbol(), "a3", { grupo: "B1", indice: 0 });
    expect(ids(r[0])).toEqual(["A1:a1,a2", "A2:"]);
    expect(ids(r[1])).toEqual(["B1:a3,b1"]);
  });
  it("al bajar en el mismo grupo, el índice cuenta sin la clase que se mueve", () => {
    const r = moverClase(arbol(), "a1", { grupo: "A1", indice: 2 });
    expect(ids(r[0])).toEqual(["A1:a2,a1", "A2:a3"]);
  });
  it("a un grupo que no existe no cambia nada", () => {
    expect(moverClase(arbol(), "a1", { grupo: "ZZ", indice: 0 })).toEqual(arbol());
  });
  it("↑ ↓ en móvil: pasa al grupo de al lado en los bordes y no sale del módulo", () => {
    expect(ids(moverClasePaso(arbol(), "a3", -1)[0])).toEqual(["A1:a1,a2,a3", "A2:"]);
    expect(ids(moverClasePaso(arbol(), "a2", 1)[0])).toEqual(["A1:a1", "A2:a2,a3"]);
    expect(ids(moverClasePaso(arbol(), "a1", -1)[0])).toEqual(["A1:a1,a2", "A2:a3"]);
    expect(ids(moverClasePaso(arbol(), "a3", 1)[0])).toEqual(["A1:a1,a2", "A2:a3"]);
  });
});

describe("lo que se guarda", () => {
  it("solo los módulos pedidos, con sus grupos y clases en orden", () => {
    const r = moverClase(arbol(), "a3", { grupo: "B1", indice: 1 });
    expect(estructuraDe(r, ["A", "B"])).toEqual([
      { modulo: "A", grupos: [{ grupo: "A1", clases: ["a1", "a2"] }, { grupo: "A2", clases: [] }] },
      { modulo: "B", grupos: [{ grupo: "B1", clases: ["b1", "a3"] }] },
    ]);
  });
});

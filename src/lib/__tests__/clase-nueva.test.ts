// «+ Nueva clase» con grupo nuevo opcional (Cristian, 6 nov): número, orden de la clase y orden del grupo nuevo.
import { describe, expect, it } from "vitest";
import { planClaseNueva } from "../contenido/clase-nueva";

describe("planClaseNueva", () => {
  it("va detrás de la última clase y del último grupo", () => {
    const clases = [{ num: "01", orden: 1 }, { num: "13", orden: 13 }, { num: "02", orden: 2 }];
    const grupos = [{ orden: 1 }, { orden: 5 }, { orden: 3 }];
    expect(planClaseNueva(clases, grupos)).toEqual({ num: "14", orden: 14, ordenGrupo: 6 });
  });

  it("en un módulo vacío empieza en 01 y en el grupo 1", () => {
    expect(planClaseNueva([], [])).toEqual({ num: "01", orden: 1, ordenGrupo: 1 });
  });

  it("ignora números que no son números", () => {
    expect(planClaseNueva([{ num: "B1", orden: 4 }, { num: "03", orden: 3 }], [{ orden: 2 }])).toEqual({ num: "04", orden: 5, ordenGrupo: 3 });
  });
});

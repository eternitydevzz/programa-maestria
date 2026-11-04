// Panel → Ajustes (§8.8): planes, puntos, directos y popup de subir de plan (sin base de datos)
import { describe, expect, it } from "vitest";
import { esquemaDirectos, esquemaDuracion, esquemaPopup, esquemaPuntos, estable, POPUP_POR_DEFECTO, popupConDefecto } from "../panel/ajustes-panel";

const DIRECTOS = { dias: [5, 1, 3], hora: "19:00", duracion_min: 60, titulo: "Directo L · X · V", enlace_sala: "" };
const PUNTOS = { clase: 10, modulo: 50, entregable_enviado: 20, entregable_aprobado: 30, directo: 20, comentario: 10, publicacion: 10, test: 50 };

describe("Ajustes del panel", () => {
  it("duración del completo: entero de 1 a 36", () => {
    expect(esquemaDuracion.safeParse(6).success).toBe(true);
    for (const m of [0, 37, 6.5, Number.NaN]) expect(esquemaDuracion.safeParse(m).success).toBe(false);
  });
  it("puntos: enteros ≥ 0 y todos los motivos", () => {
    expect(esquemaPuntos.safeParse(PUNTOS).success).toBe(true);
    expect(esquemaPuntos.safeParse({ ...PUNTOS, clase: -1 }).success).toBe(false);
    expect(esquemaPuntos.safeParse({ ...PUNTOS, clase: 2.5 }).success).toBe(false);
    expect(esquemaPuntos.safeParse({ ...PUNTOS, comentario: undefined }).success).toBe(false);
  });
  it("directos: ordena los días, enlace vacío = null, solo https", () => {
    const x = esquemaDirectos.parse(DIRECTOS);
    expect(x.dias).toEqual([1, 3, 5]);
    expect(x.enlace_sala).toBeNull();
    expect(esquemaDirectos.parse({ ...DIRECTOS, enlace_sala: "https://zoom.us/j/1" }).enlace_sala).toBe("https://zoom.us/j/1");
    for (const malo of [
      { ...DIRECTOS, enlace_sala: "http://zoom.us/j/1" },
      { ...DIRECTOS, enlace_sala: "javascript:alert(1)" },
      { ...DIRECTOS, dias: [] },
      { ...DIRECTOS, dias: [1, 1] },
      { ...DIRECTOS, dias: [7] },
      { ...DIRECTOS, hora: "7 PM" },
      { ...DIRECTOS, duracion_min: 5 },
      { ...DIRECTOS, titulo: "  " },
    ]) expect(esquemaDirectos.safeParse(malo).success).toBe(false);
  });
  it("popup: los textos de siempre son válidos; agenda solo https y 4 extras", () => {
    expect(esquemaPopup.safeParse(POPUP_POR_DEFECTO).success).toBe(true);
    expect(esquemaPopup.safeParse({ ...POPUP_POR_DEFECTO, agenda: "javascript:alert(1)" }).success).toBe(false);
    expect(esquemaPopup.safeParse({ ...POPUP_POR_DEFECTO, extras: POPUP_POR_DEFECTO.extras.slice(0, 3) }).success).toBe(false);
  });
  it("popup: lo guardado encima de lo de siempre; si no vale, lo de siempre", () => {
    expect(popupConDefecto(null)).toEqual(POPUP_POR_DEFECTO);
    expect(popupConDefecto({ titulo: "Otro" }).titulo).toBe("Otro");
    expect(popupConDefecto({ agenda: "http://malo" })).toEqual(POPUP_POR_DEFECTO);
  });
  it("comparar con las claves ordenadas", () => expect(estable({ b: 1, a: { d: 2, c: 3 } })).toBe(estable({ a: { c: 3, d: 2 }, b: 1 })));
});

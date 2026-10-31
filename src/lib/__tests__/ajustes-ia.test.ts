// C3: Panel → Ajustes → Maestro, Simulador e IA (sin base de datos)
import { describe, expect, it } from "vitest";
import { esquemaAjustesIA, MODELOS_IA, nombreModelo } from "../panel/ajustes-ia";

const BUENO = {
  maestro_usos_dia: { membresia: 2, completo: 10 }, maestro_umbral_texto: 0.45, simulador_llamadas_dia: 5,
  ia_modelo_generar: "claude-sonnet-5-5", ia_modelo_maestro: "claude-opus-5-5", ia_modelo_simulador: "claude-sonnet-5-5", ia_modelo_prerevision: "claude-sonnet-5-5",
};

describe("Ajustes de IA", () => {
  it("solo modelos con precio, sin el simulador", () => {
    expect(MODELOS_IA).toEqual(["claude-sonnet-5-5", "claude-opus-5-5"]);
    expect(nombreModelo("claude-sonnet-5-5")).toBe("Claude Sonnet 5.5");
  });
  it("los valores del plan son válidos", () => expect(esquemaAjustesIA.safeParse(BUENO).success).toBe(true));
  it("rechaza modelos sin precio, umbral fuera de 0–1, negativos y decimales en usos", () => {
    for (const malo of [
      { ...BUENO, ia_modelo_maestro: "gpt-5" },
      { ...BUENO, ia_modelo_generar: "simulador" },
      { ...BUENO, maestro_umbral_texto: 1.2 },
      { ...BUENO, simulador_llamadas_dia: -1 },
      { ...BUENO, maestro_usos_dia: { membresia: 2.5, completo: 10 } },
      { ...BUENO, maestro_usos_dia: { membresia: Number.NaN, completo: 10 } },
    ]) expect(esquemaAjustesIA.safeParse(malo).success).toBe(false);
  });
});

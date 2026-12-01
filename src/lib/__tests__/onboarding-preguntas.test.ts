// Mejora 5 (1 dic): las 10 preguntas son las del formulario de GHL guardado, tal cual, y ninguna se queda vacía.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PREGUNTAS_ONBOARDING, esquemaRespuestas, respuestasLegibles } from "@/lib/onboarding/preguntas";

const GHL = "/Users/cristianortiz/PROYECTOS/GENERAL/ACADEMY/respaldos/ghl-onboarding/onboarding-page-973344.html";
let html = "";
try { html = readFileSync(GHL, "utf8"); } catch { /* en el CI no está la copia de GHL: esa comprobación se salta */ }

const buenas = {
  canal: "YouTube", frustracion: "Trabajaba mucho", tiempo_decision: "1 a 4 semanas", detonante: "Vi un caso real",
  que_convencio: { opciones: ["La garantía"], otro: "" }, explicacion_amigo: "Porque enseñan a vender con IA",
  nivel_ia: "Casi nada", casi_no_entra: "No, nada", freno: "El tiempo", resultado_6_meses: "3 clientes",
};

describe("10 preguntas del onboarding", () => {
  it("son 10, en el orden de GHL, con opciones en la 1, 3, 5 y 7", () => {
    expect(PREGUNTAS_ONBOARDING).toHaveLength(10);
    expect(PREGUNTAS_ONBOARDING.map((p) => p.id)).toEqual(["canal", "frustracion", "tiempo_decision", "detonante", "que_convencio",
      "explicacion_amigo", "nivel_ia", "casi_no_entra", "freno", "resultado_6_meses"]);
    expect(PREGUNTAS_ONBOARDING.map((p, i) => [i + 1, Boolean(p.opciones)]).filter(([, o]) => o).map(([n]) => n)).toEqual([1, 3, 5, 7]);
    expect(PREGUNTAS_ONBOARDING[5].texto).toContain("Código Maestría");   // tal cual en GHL
  });
  it.runIf(html)("cada texto y cada opción está, igual, en el HTML de GHL", () => {
    for (const p of PREGUNTAS_ONBOARDING) {
      expect(html).toContain(`q: '${p.texto}'`);
      for (const [t, e] of p.opciones ?? []) expect(html).toContain(`['${t}', '${e}']`);
    }
  });
  it("acepta 10 respuestas completas y guarda «varias» como lista (con «Otro»)", () => {
    const r = esquemaRespuestas.safeParse(buenas);
    expect(r.success).toBe(true);
    const otro = esquemaRespuestas.safeParse({ ...buenas, que_convencio: { opciones: [], otro: "Un amigo" } });
    expect(otro.success && otro.data.que_convencio).toEqual(["Otro: Un amigo"]);
  });
  it("ninguna vacía, ni opciones inventadas", () => {
    expect(esquemaRespuestas.safeParse({ ...buenas, frustracion: "   " }).success).toBe(false);
    expect(esquemaRespuestas.safeParse({ ...buenas, canal: "Facebook" }).success).toBe(false);
    expect(esquemaRespuestas.safeParse({ ...buenas, que_convencio: { opciones: [], otro: "" } }).success).toBe(false);
    expect(esquemaRespuestas.safeParse({ ...buenas, resultado_6_meses: undefined }).success).toBe(false);
  });
  // Panel → Alumnos (5): la ficha enseña cada pregunta con su respuesta, en orden; las listas, separadas por comas
  it("respuestasLegibles: pregunta → respuesta, en el orden de GHL", () => {
    const r = esquemaRespuestas.parse(buenas);
    const l = respuestasLegibles(r);
    expect(l).toHaveLength(10);
    expect(l[0]).toEqual({ pregunta: "¿Cómo nos conociste?", respuesta: "YouTube" });
    expect(l[4].respuesta).toBe("La garantía");
    expect(respuestasLegibles({ canal: "Otro", que_convencio: ["El precio", "Otro: Un amigo"] })[1]).toEqual({ pregunta: "¿Qué era lo que más te frustraba de tu situación antes de entrar?", respuesta: "—" });
    expect(respuestasLegibles({ que_convencio: ["El precio", "Otro: Un amigo"] })[4].respuesta).toBe("El precio, Otro: Un amigo");
    expect(respuestasLegibles(null)).toEqual([]);
  });
});

// Pruebas de la entrega 0 sin base de datos ni clave: coste de cada modelo, simulador y JSON de «Generar con IA».
import { describe, expect, it } from "vitest";
import { esquemaGeneracion, generacionValida } from "../ia/esquemas";
import { calcularCoste } from "../ia/precios";
import { simularGeneracion } from "../ia/simulador";

const TRANSCRIPCION = `Hola, en esta clase vamos a instalar Claude Code en tu ordenador. Primero abre la terminal y comprueba que tienes Node instalado.
Después ejecuta el comando de instalación y espera a que termine. Cuando acabe, entra en la carpeta de tu proyecto y escribe claude.
Por último, pídele que te explique tu proyecto. ¡Y listo! Ya tienes tu primer asistente funcionando.`;

describe("coste de una llamada", () => {
  it("Sonnet 5.5: $2 entrada y $10 salida por millón", () => {
    expect(calcularCoste("claude-sonnet-5-5", { tokensIn: 1_000_000, tokensOut: 1_000_000 })).toBe(12);
    expect(calcularCoste("claude-sonnet-5-5", { tokensIn: 10_000, tokensOut: 2_000 })).toBe(0.04);
  });
  it("cuenta la caché: lectura $0,20 y escritura $2,50 por millón en Sonnet 5.5", () => {
    expect(calcularCoste("claude-sonnet-5-5", { tokensIn: 0, tokensOut: 0, cacheLectura: 1_000_000, cacheEscritura: 1_000_000 })).toBe(2.7);
  });
  it("Opus 5.5: $4 entrada y $20 salida por millón", () => {
    expect(calcularCoste("claude-opus-5-5", { tokensIn: 500_000, tokensOut: 100_000 })).toBe(4);
  });
  it("redondea a 5 decimales (numeric(10,5))", () => {
    expect(calcularCoste("claude-sonnet-5-5", { tokensIn: 1, tokensOut: 1 })).toBe(0.00001);
  });
  it("el simulador cuesta 0", () => {
    expect(calcularCoste("simulador", { tokensIn: 123, tokensOut: 456 })).toBe(0);
  });
  it("un modelo sin precio da error (no se apunta como gratis)", () => {
    expect(() => calcularCoste("claude-inventado", { tokensIn: 1, tokensOut: 1 })).toThrow(/No hay precio/);
    expect(() => calcularCoste("toString", { tokensIn: 1, tokensOut: 1 })).toThrow(/No hay precio/);
  });
});

describe("simulador de Generar con IA", () => {
  const g = simularGeneracion("Instalar Claude Code", TRANSCRIPCION);

  it("devuelve el mismo JSON que pide el editor (también el diagrama con flechas válidas)", () => {
    expect(generacionValida.safeParse(g).success).toBe(true);
  });
  it("sale de la transcripción y avisa de que es un ejemplo", () => {
    expect(g.resumen).toMatch(/^\[Ejemplo del simulador\] Hola, en esta clase vamos a instalar Claude Code/);
    expect(g.checklist[1]).toBe("Primero abre la terminal y comprueba que tienes Node instalado.");
    expect(g.faq.length).toBeGreaterThan(0);
  });
  it("el diagrama va de inicio a fin, en cadena", () => {
    expect(g.diagrama.nodos[0].tipo).toBe("inicio");
    expect(g.diagrama.nodos.at(-1)?.tipo).toBe("fin");
    expect(g.diagrama.flechas).toHaveLength(g.diagrama.nodos.length - 1);
  });
  it("da siempre lo mismo para la misma entrada", () => {
    expect(simularGeneracion("Instalar Claude Code", TRANSCRIPCION)).toEqual(g);
  });
  it("aguanta una transcripción sin puntos y textos muy largos sin pasarse de los límites", () => {
    const larga = simularGeneracion("T".repeat(500), "palabra ".repeat(5000));
    expect(generacionValida.safeParse(larga).success).toBe(true);
  });
});

describe("JSON de Generar con IA", () => {
  it("rechaza una flecha a un recuadro que no existe", () => {
    const g = simularGeneracion("Clase", TRANSCRIPCION);
    const mala = { ...g, diagrama: { ...g.diagrama, flechas: [{ de: "inicio", a: "no-existe" }] } };
    expect(esquemaGeneracion.safeParse(mala).success).toBe(true); // la forma vale…
    expect(generacionValida.safeParse(mala).success).toBe(false); // …pero no se acepta
  });
});

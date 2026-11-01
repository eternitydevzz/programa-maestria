// Pruebas de la Fase 6 · A3a sin base de datos ni clave: lo que llega a /api/maestro, el mapa del programa según el
// plan, cómo se enseña una respuesta guardada, el % resuelto sin IA y el formulario del panel de respuestas.
import { describe, expect, it } from "vitest";
import type { Catalogo } from "../contenido/catalogo";
import { AVISO_USO_DEVUELTO, avisoUsoDevuelto, esquemaRespuesta, mapaDelPrograma, porcentajeSinIA, textoGuardada, usoDevuelto, validarMensajes } from "../maestro/maestro";

const mod = (id: string, codigo: string, extra: Partial<Catalogo["modulos"][number]> = {}) => ({
  id, slug: codigo.toLowerCase(), codigo, titulo: `Módulo ${codigo}`, fase: 1, portada: null, orden: 1, es_bonus: false, enlace: null,
  estado: "publicada", oculto: false, en_membresia: true, en_completo: true, ...extra,
});
const cl = (id: string, modulo_id: string, num: string, extra: Partial<Catalogo["clases"][number]> = {}) => ({
  id, modulo_id, num, titulo: `Clase ${num}`, tipo: "grabada", solo_completo: false, orden: Number(num), estado: "publicada",
  activo: null, duracion_min: null, grupo: "G", grupo_orden: 1, ...extra,
});
const cat: Catalogo = {
  modulos: [mod("m1", "M01"), mod("b1", "B01", { es_bonus: true })],
  clases: [cl("c1", "m1", "01", { activo: "Tu stack" }), cl("c2", "m1", "02", { solo_completo: true, titulo: "Secreto del completo" })],
};
const sistemas = [{ nombre: "Dashboard", nivel: "Intermedio", tiempo: "2 h", stack: ["n8n"], descripcion: "Un panel." }];

describe("lo que llega a Maestro", () => {
  it("acepta una conversación que acaba en el alumno", () => {
    expect(validarMensajes({ messages: [{ role: "user", content: "Hola" }] })).toEqual([{ role: "user", content: "Hola" }]);
  });
  it("rechaza vacíos, roles raros, textos largos, más de 30 turnos o que acabe en Maestro", () => {
    expect(validarMensajes({ messages: [] })).toBeNull();
    expect(validarMensajes({ messages: [{ role: "system", content: "x" }] })).toBeNull();
    expect(validarMensajes({ messages: [{ role: "user", content: "x".repeat(4001) }] })).toBeNull();
    expect(validarMensajes({ messages: Array.from({ length: 31 }, () => ({ role: "user", content: "x" })) })).toBeNull();
    expect(validarMensajes({ messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] })).toBeNull();
    expect(validarMensajes(null)).toBeNull();
  });
});

describe("mapa del programa según el plan (§8.6: el Club no recibe lo del completo)", () => {
  it("el completo ve sus clases con el activo y los Sistemas", () => {
    const m = mapaDelPrograma(cat, "completo", sistemas);
    expect(m).toContain("M01 · Módulo M01");
    expect(m).toContain("Clase 01: Clase 01 → activo: Tu stack");
    expect(m).toContain("Clase 02: Secreto del completo");
    expect(m).toContain("- Dashboard (Intermedio, 2 h, n8n): Un panel.");
  });
  it("el Club no recibe el título de un episodio «solo completo», solo que existe, ni el detalle de los Sistemas", () => {
    const m = mapaDelPrograma(cat, "membresia", sistemas);
    expect(m).not.toContain("Secreto del completo");
    expect(m).toContain("Clase 02: (solo en el programa completo)");
    expect(m).not.toContain("Un panel.");
    expect(m).toContain("Los Sistemas son del programa completo");
  });
  it("no lleva fechas ni nada que cambie cada día (para la caché del system prompt)", () => {
    expect(mapaDelPrograma(cat, "completo", sistemas)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});

describe("respuesta guardada", () => {
  it("añade dónde verlo en la clase, con el código del módulo (la pantalla lo convierte en enlace)", () => {
    expect(textoGuardada("Así se hace.", { codigo: "M04", num: "03" })).toBe("Así se hace.\n\nMás en M04 · Clase 03.");
    expect(textoGuardada("Solo texto.", null)).toBe("Solo texto.");
  });
});

describe("si Claude falla, se devuelve el uso del día", () => {
  it("el aviso dice el motivo y que no se descontó el uso", () => {
    const aviso = avisoUsoDevuelto("Maestro no pudo responder ahora (529).");
    expect(aviso).toBe(`\n\nMaestro no pudo responder ahora (529). ${AVISO_USO_DEVUELTO}`);
  });
  it("la pantalla lo reconoce al final de la respuesta, también tras un texto cortado a mitad", () => {
    expect(usoDevuelto(avisoUsoDevuelto("Maestro no pudo responder ahora."))).toBe(true);
    expect(usoDevuelto(`Primero mira M04 y${avisoUsoDevuelto("Maestro no pudo responder ahora.")}`)).toBe(true);
  });
  it("una respuesta normal, o que solo nombra el aviso en medio, no devuelve nada", () => {
    expect(usoDevuelto("Mira M04 · Clase 03.")).toBe(false);
    expect(usoDevuelto(`${AVISO_USO_DEVUELTO} Pero sigue la respuesta.`)).toBe(false);
    expect(usoDevuelto("")).toBe(false);
  });
});

describe("% resuelto sin IA", () => {
  it("guardadas / total, redondeado; sin preguntas, nada", () => {
    expect(porcentajeSinIA({ texto: 9, total: 10 })).toBe(90);
    expect(porcentajeSinIA({ texto: 1, total: 3 })).toBe(33);
    expect(porcentajeSinIA({ texto: 0, total: 0 })).toBeNull();
  });
});

describe("formulario del panel de respuestas", () => {
  const base = { pregunta: "¿Cómo instalo Claude?", variantes: "Instalar Claude\n\n  Configurar Claude  ", respuesta: "Así.", claseId: null, publicada: false };
  it("las variantes van una por línea, sin vacías ni repetidas", () => {
    expect(esquemaRespuesta.parse({ ...base, variantes: "a\na\n b " }).variantes).toEqual(["a", "b"]);
    expect(esquemaRespuesta.parse(base).variantes).toEqual(["Instalar Claude", "Configurar Claude"]);
  });
  it("pide pregunta y respuesta, con sus límites", () => {
    expect(esquemaRespuesta.safeParse({ ...base, pregunta: " " }).success).toBe(false);
    expect(esquemaRespuesta.safeParse({ ...base, respuesta: "" }).success).toBe(false);
    expect(esquemaRespuesta.safeParse({ ...base, respuesta: "x".repeat(4001) }).success).toBe(false);
  });
});

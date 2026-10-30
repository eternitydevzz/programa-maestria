// Pruebas de la Fase 3 · entrega 2 sin base de datos: qué parte del catálogo con caché ve cada uno (misma regla que
// RLS) y lo que acepta el editor de clase.
import { describe, expect, it } from "vitest";
import { filtrarCatalogo, type Catalogo } from "../contenido/catalogo";
import { esquemaCambiosContenido, esquemaDatosClase, esquemaSkill, lineas, nombreSeguro, rutaArchivo } from "../contenido/editor";

const mod = (id: string, extra: Partial<Catalogo["modulos"][number]> = {}) => ({
  id, slug: id, codigo: id, titulo: id, fase: null, portada: null, orden: 1, es_bonus: false, enlace: null,
  estado: "publicada", oculto: false, en_membresia: true, en_completo: true, ...extra,
});
const cl = (id: string, modulo_id: string, estado = "publicada") => ({
  id, modulo_id, num: "01", titulo: id, tipo: "grabada", solo_completo: false, orden: 1, estado, activo: null, duracion_min: null, grupo: "G", grupo_orden: 1,
});
const cat: Catalogo = {
  modulos: [mod("abierto"), mod("oculto", { oculto: true }), mod("borrador", { estado: "borrador" }), mod("solo-completo", { en_membresia: false })],
  clases: [cl("c1", "abierto"), cl("c2", "abierto", "borrador"), cl("c3", "oculto"), cl("c4", "solo-completo")],
};

describe("catálogo con caché: lo que ve cada uno", () => {
  it("el Club ve solo lo publicado, visible y de su plan", () => {
    const r = filtrarCatalogo(cat, { rol: "alumno", plan: "membresia" }, true);
    expect(r.modulos.map((m) => m.id)).toEqual(["abierto"]);
    expect(r.clases.map((c) => c.id)).toEqual(["c1"]);
  });
  it("el completo ve también los módulos solo del completo", () => {
    const r = filtrarCatalogo(cat, { rol: "alumno", plan: "completo" }, true);
    expect(r.modulos.map((m) => m.id)).toEqual(["abierto", "solo-completo"]);
    expect(r.clases.map((c) => c.id)).toEqual(["c1", "c4"]);
  });
  it("un alumno sin acceso (pausado) no ve nada", () => {
    expect(filtrarCatalogo(cat, { rol: "alumno", plan: "completo" }, false)).toEqual({ modulos: [], clases: [] });
  });
  it("el equipo lo ve todo, también ocultos y borradores", () => {
    const r = filtrarCatalogo(cat, { rol: "editor", plan: null }, true);
    expect(r.modulos).toHaveLength(4);
    expect(r.clases).toHaveLength(4);
  });
});

describe("editor de clase", () => {
  it("un texto vacío se guarda como null (el bloque no sale)", () => {
    const r = esquemaCambiosContenido.parse({ resumen: "   ", tu_tarea: " Hazlo " });
    expect(r).toEqual({ resumen: null, tu_tarea: "Hazlo" });
  });
  it("rúbrica y checklist: una línea por criterio, sin líneas vacías", () => {
    expect(lineas("uno\n\n  dos  \n")).toEqual(["uno", "dos"]);
  });
  it("rechaza un diagrama con una flecha a un recuadro que no existe", () => {
    const r = esquemaCambiosContenido.safeParse({ diagrama: { nodos: [{ id: "n1", titulo: "A" }, { id: "n2", titulo: "B" }], flechas: [{ de: "n1", a: "n9" }] } });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toContain("no existe");
  });
  it("rechaza un recuadro sin título con un mensaje en español", () => {
    const r = esquemaCambiosContenido.safeParse({ diagrama: { nodos: [{ id: "n1", titulo: " " }, { id: "n2", titulo: "B" }], flechas: [] } });
    expect(r.error?.issues[0]?.message).toBe("Cada recuadro del diagrama necesita un título.");
  });
  it("no deja guardar columnas que no existen", () => {
    expect(esquemaCambiosContenido.safeParse({ fts: "x" }).success).toBe(false);
    expect(esquemaDatosClase.safeParse({ modulo_id: "x" }).success).toBe(false);
  });
  it("una skill SKILL.md necesita su SKILL.md, y una de texto su texto", () => {
    expect(esquemaSkill.safeParse({ nombre: "Mi skill", descripcion: null, formato: "skill_md", skill_md: "", texto_pegar: null }).success).toBe(false);
    expect(esquemaSkill.safeParse({ nombre: "Mi skill", descripcion: null, formato: "texto", skill_md: null, texto_pegar: "Pega esto" }).success).toBe(true);
  });
  it("la ruta del archivo va por el id de la clase y sin caracteres raros", () => {
    expect(nombreSeguro("Comparativa de herramientas (v2).pdf")).toBe("Comparativa-de-herramientas-v2-.pdf");
    expect(nombreSeguro("../../etc/passwd")).toBe("etc-passwd");
    expect(rutaArchivo("abc", "1234", "Guía ñ.pdf")).toBe("clase/abc/1234-Guia-n.pdf");
  });
});

// Pruebas de la Fase 3 · entrega 4 sin base de datos: «Simular semana» y «Ver borradores» del equipo, filtros del
// árbol, clase destacada de Inicio, limpieza de HTML de la IA y los arreglos de las diferencias de A1.
import { describe, expect, it } from "vitest";
import { contarFiltros, filtrarArbol, type ModuloArbol } from "../contenido/arbol";
import { agruparPorModulo, trozo } from "../contenido/notas";
import { bienvenida, elegirDestacada, ESTADO_ENTREGABLE, faltan, miniRanking } from "../contenido/inicio";
import { aperturaSimulada, catalogoSimulado, hoySimulado, leerSimulacion } from "../contenido/simular";
import type { Catalogo } from "../contenido/catalogo";
import { diferenciasTexto, ladoDe } from "../ia/diferencias";
import { limpiarPropuesta, sinHtml } from "../ia/esquemas";

const club = { plan: "membresia" as const, semana: 1, borradores: false };

describe("simular semana: la cookie", () => {
  it("lee una simulación válida", () => {
    expect(leerSimulacion(JSON.stringify({ plan: "completo", semana: 3, borradores: true }))).toEqual({ plan: "completo", semana: 3, borradores: true });
  });
  it("cualquier cosa rara = sin simular", () => {
    expect(leerSimulacion(undefined)).toBeNull();
    expect(leerSimulacion("no es json")).toBeNull();
    expect(leerSimulacion(JSON.stringify({ plan: "gratis", semana: 3, borradores: false }))).toBeNull();
    expect(leerSimulacion(JSON.stringify({ plan: "completo", semana: 0, borradores: false }))).toBeNull();
  });
});

describe("simular semana: qué módulos se abren", () => {
  const drip = (club: number, completo: number, fecha: string | null = null) => ({ es_bonus: false, drip_membresia_semana: club, drip_completo_semana: completo, desbloqueo_fecha: fecha });
  const hoy = "2026-10-30";

  it("la fecha simulada es hoy + (N−1) semanas", () => {
    expect(hoySimulado(hoy, { ...club, semana: 1 })).toBe("2026-10-30");
    expect(hoySimulado(hoy, { ...club, semana: 3 })).toBe("2026-11-13");
  });
  it("semana 1: abre lo de la semana 1 y no lo de la 2 (abre dentro de 7 días)", () => {
    expect(aperturaSimulada(drip(1, 1), club, hoy)).toEqual({ abierto: true, abre: "2026-10-30" });
    expect(aperturaSimulada(drip(2, 2), club, hoy)).toEqual({ abierto: false, abre: "2026-11-06" });
  });
  it("cada plan usa su drip", () => {
    expect(aperturaSimulada(drip(5, 2), { ...club, semana: 3 }, hoy).abierto).toBe(false);
    expect(aperturaSimulada(drip(5, 2), { plan: "completo", semana: 3, borradores: false }, hoy).abierto).toBe(true);
  });
  it("un módulo con fecha se abre según la fecha simulada", () => {
    expect(aperturaSimulada(drip(1, 1, "2026-11-10"), club, hoy)).toEqual({ abierto: false, abre: "2026-11-10" });
    expect(aperturaSimulada(drip(1, 1, "2026-11-10"), { ...club, semana: 3 }, hoy)).toEqual({ abierto: true, abre: "2026-11-10" });
  });
  it("el bonus siempre abierto y sin fecha", () => {
    expect(aperturaSimulada({ ...drip(9, 9), es_bonus: true }, club, hoy)).toEqual({ abierto: true, abre: null });
  });
});

describe("simular semana: qué ve el equipo («Ver borradores»)", () => {
  const mod = (id: string, extra: Partial<Catalogo["modulos"][number]> = {}) => ({
    id, slug: id, codigo: id, titulo: id, fase: null, portada: null, orden: 1, es_bonus: false, enlace: null,
    estado: "publicada", oculto: false, en_membresia: true, en_completo: true, ...extra,
  });
  const cl = (id: string, modulo_id: string, estado = "publicada") => ({
    id, modulo_id, num: "01", titulo: id, tipo: "grabada", solo_completo: false, orden: 1, estado, activo: null, duracion_min: null, grupo: "G", grupo_orden: 1,
  });
  const cat: Catalogo = {
    modulos: [mod("abierto"), mod("oculto", { oculto: true }), mod("borrador", { estado: "borrador" }), mod("solo-completo", { en_membresia: false })],
    clases: [cl("c1", "abierto"), cl("c2", "abierto", "borrador"), cl("c3", "borrador"), cl("c4", "solo-completo")],
  };
  const ids = (c: Catalogo) => [c.modulos.map((m) => m.id), c.clases.map((x) => x.id)];

  it("sin «Ver borradores», como un alumno de ese plan: solo lo publicado y visible", () => {
    expect(ids(catalogoSimulado(cat, club))).toEqual([["abierto"], ["c1"]]);
    expect(ids(catalogoSimulado(cat, { ...club, plan: "completo" }))).toEqual([["abierto", "solo-completo"], ["c1", "c4"]]);
  });
  it("con «Ver borradores», también los borradores (nunca lo oculto)", () => {
    expect(ids(catalogoSimulado(cat, { ...club, borradores: true }))).toEqual([["abierto", "borrador"], ["c1", "c2", "c3"]]);
  });
});

describe("filtros del árbol: Sin vídeo y Borradores", () => {
  const c = (id: string, estado: string, conVideo: boolean) => ({ id, num: id, titulo: id, estado, estadoProduccion: "pendiente", soloCompleto: false, version: "v", conVideo });
  const m = (id: string, clases: ReturnType<typeof c>[]): ModuloArbol => ({
    id, slug: id, codigo: id, titulo: id, version: "v", esBonus: false, oculto: false, enMembresia: true, enCompleto: true,
    dripMembresia: 1, dripCompleto: 1, desbloqueoFecha: null, grupos: [{ id: `g-${id}`, nombre: "G", clases }],
  });
  const lista = [m("M1", [c("a", "publicada", true), c("b", "borrador", false)]), m("M2", [c("d", "publicada", true)]), m("M3", [c("e", "publicada", false)])];

  it("cuenta cuántas hay de cada", () => {
    expect(contarFiltros(lista)).toEqual({ sinVideo: 2, borradores: 1 });
  });
  it("«Todo» deja la lista igual", () => {
    expect(filtrarArbol(lista, "todo")).toBe(lista);
  });
  it("«Sin vídeo»: solo los módulos con alguna clase sin vídeo, y solo esas clases", () => {
    const r = filtrarArbol(lista, "sin_video");
    expect(r.map((x) => [x.id, x.grupos[0].clases.map((y) => y.id)])).toEqual([["M1", ["b"]], ["M3", ["e"]]]);
  });
  it("«Borradores»: solo las clases en borrador", () => {
    expect(filtrarArbol(lista, "borradores").map((x) => [x.id, x.grupos[0].clases.map((y) => y.id)])).toEqual([["M1", ["b"]]]);
  });
});

describe("clase destacada de Inicio", () => {
  const cl = (id: string) => ({ id });
  it("la elegida por el admin, si el alumno la tiene abierta", () => {
    expect(elegirDestacada({ elegidaId: "x", disponibles: [cl("a"), cl("x")], porDefectoId: "a", continuarId: "a", empieza: [cl("a"), cl("b")] })?.id).toBe("x");
  });
  it("si no le toca (cerrada o de otro plan), la de por defecto (M01 · Clase 01)", () => {
    expect(elegirDestacada({ elegidaId: "nope", disponibles: [cl("a"), cl("b")], porDefectoId: "b", continuarId: "a", empieza: [cl("a"), cl("b")] })?.id).toBe("b");
  });
  it("sin elegida y sin la de por defecto: la primera de «Empieza por aquí»", () => {
    expect(elegirDestacada({ elegidaId: null, disponibles: [cl("a")], porDefectoId: null, continuarId: null, empieza: [cl("a")] })?.id).toBe("a");
  });
  it("si coincide con «Continuar», enseña otra de «Empieza por aquí» para no repetir", () => {
    expect(elegirDestacada({ elegidaId: null, disponibles: [cl("a"), cl("b")], porDefectoId: "a", continuarId: "a", empieza: [cl("a"), cl("b")] })?.id).toBe("b");
  });
  it("sin nada abierto, ninguna", () => {
    expect(elegirDestacada({ elegidaId: "x", disponibles: [], porDefectoId: null, continuarId: null, empieza: [] })).toBeNull();
  });
});

describe("§16: lo que devuelve la IA se guarda sin HTML", () => {
  it("quita etiquetas y comentarios, deja el texto y los signos sueltos", () => {
    expect(sinHtml('Hola <b>tú</b><script>alert(1)</script> <img src=x onerror="y">fin')).toBe("Hola túalert(1) fin");
    expect(sinHtml("Si 3 < 5 y 7 > 2, vale.<!-- nota -->")).toBe("Si 3 < 5 y 7 > 2, vale.");
  });
  it("limpia todos los textos de la propuesta, también dentro de listas y del diagrama", () => {
    const p = limpiarPropuesta({
      resumen: "<p>Uno</p>", checklist: ["<i>Paso</i>"],
      diagrama: { nodos: [{ id: "a", titulo: "<b>A</b>" }, { id: "b", titulo: "B" }], flechas: [{ de: "a", a: "b" }] },
      faq: [{ pregunta: "<u>¿P?</u>", respuesta: "R" }],
    });
    expect(p).toEqual({
      resumen: "Uno", checklist: ["Paso"],
      diagrama: { nodos: [{ id: "a", titulo: "A" }, { id: "b", titulo: "B" }], flechas: [{ de: "a", a: "b" }] },
      faq: [{ pregunta: "¿P?", respuesta: "R" }],
    });
  });
});

describe("diferencias de A1: resaltado seguido", () => {
  it("lo que se va sale en un solo trozo, con sus espacios, en «Ahora»", () => {
    const antes = ladoDe(diferenciasTexto("Antes de construir nada.", "Hola mundo."), "antes");
    expect(antes.filter((t) => t.tipo === "menos").map((t) => t.texto)).toEqual(["Antes de construir nada"]);
  });
  it("y lo nuevo, en un solo trozo en «Nuevo»", () => {
    const nuevo = ladoDe(diferenciasTexto("Antes de construir nada.", "Hola mundo bonito."), "nuevo");
    expect(nuevo.filter((t) => t.tipo === "mas").map((t) => t.texto)).toEqual(["Hola mundo bonito"]);
  });
  it("lo igual sigue sin marcar", () => {
    const nuevo = ladoDe(diferenciasTexto("Abre la terminal.", "Abre la terminal ahora."), "nuevo");
    expect(nuevo.map((t) => [t.tipo, t.texto])).toEqual([["igual", "Abre la terminal"], ["mas", " ahora"], ["igual", "."]]);
  });
});

describe("Inicio · Esta semana (cierre del alumno)", () => {
  it("saludo según «Mago / Maga»; neutro si no eligió", () => {
    expect(bienvenida("femenino")).toBe("Bienvenida a");
    expect(bienvenida("masculino")).toBe("Bienvenido a");
    expect(bienvenida(null)).toBe("Te damos la bienvenida a");
  });
  it("mini ranking: top 5 y, si no está, su fila al final", () => {
    const filas = Array.from({ length: 8 }, (_, i) => ({ puesto: i + 1, soy_yo: i === 6 }));
    expect(miniRanking(filas).map((f) => f.puesto)).toEqual([1, 2, 3, 4, 5, 7]);
    const dentro = filas.map((f) => ({ ...f, soy_yo: f.puesto === 2 }));
    expect(miniRanking(dentro).map((f) => f.puesto)).toEqual([1, 2, 3, 4, 5]);
    expect(miniRanking([])).toEqual([]);
  });
  it("cuenta atrás: días, horas y minutos, nunca negativa", () => {
    const ahora = new Date("2026-11-02T10:00:00Z");
    expect(faltan(new Date("2026-11-03T13:27:30Z"), ahora)).toEqual({ dias: 1, horas: 3, min: 27 });
    expect(faltan(new Date("2026-11-01T10:00:00Z"), ahora)).toEqual({ dias: 0, horas: 0, min: 0 });
  });
  it("cada estado del entregable tiene texto y color", () => {
    expect(ESTADO_ENTREGABLE.aprobado).toEqual({ texto: "Aprobado", color: "verde" });
    expect(ESTADO_ENTREGABLE.a_corregir.color).toBe("rojo");
  });
});

describe("Mis notas (cierre del alumno)", () => {
  const m = (codigo: string, orden: number) => ({ codigo, titulo: `Módulo ${codigo}`, orden });
  it("agrupa por módulo en el orden del Classroom", () => {
    const notas = [{ id: 1, modulo: m("M03", 3) }, { id: 2, modulo: m("M01", 1) }, { id: 3, modulo: m("M03", 3) }];
    const g = agruparPorModulo(notas);
    expect(g.map((x) => x.modulo.codigo)).toEqual(["M01", "M03"]);
    expect(g[1].notas.map((n) => n.id)).toEqual([1, 3]);
    expect(agruparPorModulo([])).toEqual([]);
  });
  it("el trozo de la tarjeta: corto entero; largo sin cortar palabras y con «…»", () => {
    expect(trozo("  hola\n\nmundo ")).toBe("hola mundo");
    const largo = "palabra ".repeat(60);
    const t = trozo(largo);
    expect(t.endsWith("palabra…")).toBe(true);
    expect(t.length).toBeLessThanOrEqual(221);
  });
});

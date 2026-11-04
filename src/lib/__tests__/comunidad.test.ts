// Comunidad real (Jose, 3 nov): validación al publicar y comentar, «hace cuánto», y filas de la base de datos → muro.
import { describe, expect, it } from "vitest";
import { FOTO_EQUIPO, aLideres, aVista, dominioDe, textoOAdjunto, esquemaComentar, esquemaPublicar, haceCuanto, iniciales, mensajeError, nombreCorto, type FilaComentario, type FilaPublicacion } from "../comunidad/comunidad";

const AHORA = new Date("2026-11-03T12:00:00Z");
const hace = (min: number) => new Date(AHORA.getTime() - min * 60_000).toISOString();
const ID = "00000000-0000-4000-8000-000000000001";

const pub = (p: Partial<FilaPublicacion>): FilaPublicacion => ({
  id: ID, autor_id: "alumno-1", autor_nombre: "Valentina Ríos", como_equipo: false, categoria: "General",
  titulo: "Hola", texto: "", fijada: false, creada_en: hace(10), imagenes: [], clase_id: null, enlace: null, ...p,
});
const com = (c: Partial<FilaComentario>): FilaComentario => ({
  id: "c1", publicacion_id: ID, autor_id: "alumno-2", autor_nombre: "Diego Fernández", como_equipo: false, texto: "¡Bienvenida!", creada_en: hace(5),
  imagenes: [], clase_id: null, enlace: null, ...c,
});

describe("validación", () => {
  it("publicar: pide título, recorta espacios y no deja pasar de 200 caracteres", () => {
    expect(esquemaPublicar.safeParse({ categoria: "General", titulo: "   ", texto: "", comoEquipo: false }).success).toBe(false);
    expect(esquemaPublicar.parse({ categoria: "Victorias", titulo: "  Primer cliente  ", texto: " ok ", comoEquipo: false })).toMatchObject({ titulo: "Primer cliente", texto: "ok" });
    expect(esquemaPublicar.safeParse({ categoria: "General", titulo: "a".repeat(201), texto: "", comoEquipo: false }).success).toBe(false);
  });
  it("publicar: solo categorías que existen", () => {
    expect(esquemaPublicar.safeParse({ categoria: "Spam", titulo: "x", texto: "", comoEquipo: false }).success).toBe(false);
  });
  it("comentar: pide texto y un id válido", () => {
    expect(esquemaComentar.safeParse({ publicacionId: ID, texto: " ", comoEquipo: false }).success).toBe(false);
    expect(esquemaComentar.safeParse({ publicacionId: "p1", texto: "hola", comoEquipo: false }).success).toBe(false);
    expect(esquemaComentar.safeParse({ publicacionId: ID, texto: "a".repeat(2001), comoEquipo: false }).success).toBe(false);
    expect(esquemaComentar.parse({ publicacionId: ID, texto: " Bienvenido ", comoEquipo: true }).texto).toBe("Bienvenido");
  });
});

describe("iniciales y hace cuánto", () => {
  it("iniciales de las dos primeras palabras", () => {
    expect(iniciales("valentina ríos pérez")).toBe("VR");
    expect(iniciales("")).toBe("·");
  });
  it("ahora, minutos, horas, días y fecha", () => {
    expect(haceCuanto(hace(0), AHORA)).toBe("ahora");
    expect(haceCuanto(hace(5), AHORA)).toBe("hace 5 min");
    expect(haceCuanto(hace(180), AHORA)).toBe("hace 3 h");
    expect(haceCuanto(hace(60 * 24), AHORA)).toBe("hace 1 día");
    expect(haceCuanto(hace(60 * 24 * 3), AHORA)).toBe("hace 3 días");
    expect(haceCuanto(hace(60 * 24 * 10), AHORA)).toMatch(/\d+ \w+/);
  });
});

describe("filas → muro", () => {
  it("las fijadas primero y luego de la más nueva a la más vieja", () => {
    const v = aVista({
      publicaciones: [pub({ id: "vieja", creada_en: hace(100) }), pub({ id: "nueva", creada_en: hace(1) }), pub({ id: "fija", fijada: true, creada_en: hace(1000) })],
      comentarios: [], meGusta: [],
    }, { id: "yo", equipo: false }, AHORA);
    expect(v.map((p) => p.id)).toEqual(["fija", "nueva", "vieja"]);
  });
  it("entre las fijadas, el Anuncio (la bienvenida) va primero aunque sea la más vieja", () => {
    const v = aVista({
      publicaciones: [pub({ id: "general", fijada: true, creada_en: hace(1) }), pub({ id: "bienvenida", fijada: true, categoria: "Anuncios", creada_en: hace(500) }), pub({ id: "normal", creada_en: hace(0) })],
      comentarios: [], meGusta: [],
    }, { id: "yo", equipo: false }, AHORA);
    expect(v.map((p) => p.id)).toEqual(["bienvenida", "general", "normal"]);
  });
  it("comentarios en orden, con su autor, y quién puede borrar", () => {
    const [p] = aVista({
      publicaciones: [pub({})],
      comentarios: [com({ id: "c2", creada_en: hace(1), autor_id: "yo", autor_nombre: "Jose Gómez" }), com({ id: "c1" })],
      meGusta: [],
    }, { id: "yo", equipo: false }, AHORA);
    expect(p.comentarios).toBe(2);
    expect(p.real?.ultimoComentario).toBe("hace 1 min");
    expect(p.real?.comentarios.map((c) => [c.id, c.autor.iniciales, c.puedoBorrar])).toEqual([["c1", "DF", false], ["c2", "JG", true]]);
    expect(p.real?.puedoBorrar).toBe(false);
    expect(p.real?.puedoFijar).toBe(false);
  });
  it("«Equipo Maestria» lleva su etiqueta; el equipo puede borrar y fijar todo", () => {
    const [p] = aVista({ publicaciones: [pub({ como_equipo: true, autor_nombre: "Equipo Maestria" })], comentarios: [], meGusta: [] }, { id: "otro", equipo: true }, AHORA);
    expect(p.autor).toMatchObject({ nombre: "Equipo Maestria", iniciales: "CM", rol: "Equipo" });
    expect(p.real).toMatchObject({ puedoBorrar: true, puedoFijar: true });
  });
  it("fotos (Cristian, 4 nov): la foto actual de cada autor en publicaciones, comentarios y caras; el equipo, el logo; sin foto, nada", () => {
    const [p] = aVista({
      publicaciones: [pub({ autor_id: "alumno-1" })],
      comentarios: [com({ autor_id: "alumno-2" }), com({ id: "c2", autor_id: "equipo-1", autor_nombre: "Equipo Maestria", como_equipo: true }), com({ id: "c3", autor_id: "alumno-3", autor_nombre: "Sin Foto" })],
      meGusta: [],
      fotos: { "alumno-1": "https://firmada/1", "alumno-2": "https://firmada/2", "equipo-1": "https://firmada/no-se-usa" },
    }, { id: "yo", equipo: false }, AHORA);
    expect(p.autor.foto).toBe("https://firmada/1");
    expect(p.real?.comentarios.map((c) => c.autor.foto)).toEqual(["https://firmada/2", FOTO_EQUIPO, undefined]);
    expect(p.quienesComentan.map((a) => a.foto)).toEqual(["https://firmada/2", FOTO_EQUIPO, undefined]);
  });
  it("me gusta: el muro suma el mío aparte para no contarlo dos veces", () => {
    const [p] = aVista({
      publicaciones: [pub({})], comentarios: [],
      meGusta: [{ publicacion_id: ID, alumno_id: "yo" }, { publicacion_id: ID, alumno_id: "otro" }, { publicacion_id: "otra", alumno_id: "x" }],
    }, { id: "yo", equipo: false }, AHORA);
    expect(p.real?.meGustaYo).toBe(true);
    expect(p.likes + 1).toBe(2);
  });
});

describe("adjuntos (Cristian, 4 nov)", () => {
  it("enlace: solo http(s), recortado; vacío = sin enlace", () => {
    const base = { categoria: "General", titulo: "x", texto: "", comoEquipo: false };
    expect(esquemaPublicar.parse({ ...base, enlace: "  https://github.com/a  " }).enlace).toBe("https://github.com/a");
    expect(esquemaPublicar.parse({ ...base, enlace: "" }).enlace).toBeNull();
    expect(esquemaPublicar.parse(base).enlace).toBeNull();
    expect(esquemaPublicar.safeParse({ ...base, enlace: "javascript:alert(1)" }).success).toBe(false);
    expect(esquemaPublicar.safeParse({ ...base, enlace: "http://web.com" }).success).toBe(false);
    expect(esquemaPublicar.safeParse({ ...base, enlace: "https://a.com/" + "x".repeat(500) }).success).toBe(false);
    expect(esquemaPublicar.safeParse({ ...base, claseId: "no-uuid" }).success).toBe(false);
  });
  it("comentario: vale sin texto si lleva adjunto", () => {
    expect(esquemaComentar.safeParse({ publicacionId: ID, texto: "", comoEquipo: false }).success).toBe(false);
    expect(esquemaComentar.safeParse({ publicacionId: ID, texto: "", comoEquipo: false, enlace: "https://a.com" }).success).toBe(true);
    expect(textoOAdjunto({ texto: " ", imagenes: 1, claseId: null, enlace: null })).toBe(true);
    expect(textoOAdjunto({ texto: " ", imagenes: 0, claseId: null, enlace: null })).toBe(false);
  });
  it("dominio del enlace, sin www", () => {
    expect(dominioDe("https://www.github.com/a/b")).toBe("github.com");
    expect(dominioDe("roto")).toBe("roto");
  });
  it("muro: imágenes firmadas (solo las de la carpeta del autor), la clase que ve quien mira y el enlace con su dominio", () => {
    const [p] = aVista({
      publicaciones: [pub({ autor_id: "alumno-1", imagenes: ["alumno-1/a.webp", "otro/b.webp", "alumno-1/sin-firma.webp"], clase_id: "c-1", enlace: "https://www.notion.so/x" })],
      comentarios: [com({ autor_id: "alumno-2", imagenes: ["alumno-2/c.webp"], clase_id: "c-oculta" })],
      meGusta: [],
      imagenes: { "alumno-1/a.webp": "https://f/a", "otro/b.webp": "https://f/b", "alumno-2/c.webp": "https://f/c" },
      clases: { "c-1": { href: "/classroom/m/1", etiqueta: "Director AI · Clase 1", titulo: "Cómo dirigir" } },
    }, { id: "yo", equipo: false }, AHORA);
    expect(p.adjuntos).toEqual({ imagenes: ["https://f/a"], clase: { href: "/classroom/m/1", etiqueta: "Director AI · Clase 1", titulo: "Cómo dirigir" }, enlace: { url: "https://www.notion.so/x", dominio: "notion.so" } });
    expect(p.real?.comentarios[0]?.adjuntos).toEqual({ imagenes: ["https://f/c"], clase: null, enlace: null });
  });
});

describe("Líderes (Cristian, 4 nov)", () => {
  const fila = (puesto: number, puntos: number, soy_yo = false) => ({ puesto, nombre: `N${puesto}`, foto_url: puesto === 1 ? "https://f/1" : null, nivel: null, nivel_nombre: null, puntos, soy_yo });
  it("los 5 primeros con puntos y, aparte, mi fila", () => {
    const l = aLideres([fila(1, 690), fila(2, 50), fila(3, 35), fila(4, 20), fila(5, 10), fila(6, 8), fila(7, 5, true), fila(8, 0)]);
    expect(l.primeros.map((x) => x.puesto)).toEqual([1, 2, 3, 4, 5]);
    expect(l.primeros[0]).toMatchObject({ nombre: "N1", puntos: 690, foto: "https://f/1", yo: false });
    expect(l.yo).toMatchObject({ puesto: 7, puntos: 5, yo: true });
  });
  it("sin puntos no sale nadie, ni yo", () => {
    expect(aLideres([fila(1, 0, true)])).toEqual({ primeros: [], yo: null });
  });
});

describe("mensajes de error", () => {
  it("dice qué pasa con palabras sencillas", () => {
    expect(mensajeError("demasiadas")).toContain("Espera un rato");
    expect(mensajeError("solo_equipo")).toContain("equipo");
    expect(mensajeError(undefined)).toContain("No se ha podido guardar");
  });
});

describe("nombre corto en la comunidad (Cristian, 3 nov)", () => {
  it("«Nombre I.» como el Ranking; un solo nombre, tal cual", () => {
    expect(nombreCorto("Ana García López")).toBe("Ana G.");
    expect(nombreCorto("  luis  pérez ")).toBe("luis P.");
    expect(nombreCorto("Cristian")).toBe("Cristian");
  });
});

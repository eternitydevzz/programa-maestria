// Pruebas de la Fase 8 (C1) sin base de datos: nombres m/f, colección de certificados, tabla de niveles del panel,
// código del certificado, textos y PDF. El nivel según puntos y requisitos se prueba en rls_niveles.sql (es SQL).
import { writeFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { CLAVES_NIVEL, CREDITO_INSIGNIAS, INSIGNIAS } from "../niveles/insignias";
import { codigoValido, coleccion, esquemaNiveles, masAlto, nombreNivel, porcentajeNivel, textoPide, textosCertificado, type FilaNivel } from "../niveles/niveles";

vi.mock("server-only", () => ({}));

const TABLA: FilaNivel[] = [
  { nivel: "aprendiz", m: "Aprendiz", f: "Aprendiz", puntos: 300 },
  { nivel: "explorador", m: "Explorador", f: "Exploradora", puntos: 600 },
  { nivel: "mago", m: "Mago", f: "Maga", puntos: 1000 },
  { nivel: "maestro", m: "Maestro", f: "Maestra", puntos: 1800, entregables_completo: 5, dias_club: 60 },
  { nivel: "gran_maestro", m: "Gran Maestro", f: "Gran Maestra", puntos: 2500, entregables_completo: 10, dias_club: 120 },
];

describe("Insignias", () => {
  it("hay una por nivel, con su trazo, sus colores y su autor (crédito CC BY)", () => {
    for (const c of CLAVES_NIVEL) {
      const i = INSIGNIAS[c];
      expect(i.d.startsWith("M")).toBe(true);
      expect(i.c1).toMatch(/^\d+, \d+, \d+$/);
      expect(CREDITO_INSIGNIAS).toContain(i.icono);
      expect(CREDITO_INSIGNIAS).toContain(i.autor);
    }
    expect(CREDITO_INSIGNIAS).toContain("CC BY 3.0");
  });
});

describe("Nombres en masculino y femenino", () => {
  it("la alumna que eligió Maga ve sus niveles en femenino", () => {
    expect(TABLA.map((n) => nombreNivel(n, true))).toEqual(["Aprendiz", "Exploradora", "Maga", "Maestra", "Gran Maestra"]);
    expect(TABLA.map((n) => nombreNivel(n, false))).toEqual(["Aprendiz", "Explorador", "Mago", "Maestro", "Gran Maestro"]);
  });
});

describe("Colección de certificados del Perfil", () => {
  const certs = [
    { nivel: "aprendiz" as const, codigo: "A1B2C3D4E5", fecha: "2026-11-19T15:00:00Z" },
    { nivel: "explorador" as const, codigo: "0011223344", fecha: "2026-12-14T15:00:00Z" },
  ];
  it("los 5 en orden: los que tiene con fecha y código; los que faltan, con lo que piden", () => {
    const c = coleccion(TABLA, certs, true, "membresia");
    expect(c.map((x) => x.tiene)).toEqual([true, true, false, false, false]);
    expect(c[0]).toMatchObject({ nombre: "Aprendiz", fecha: "19 nov 2026", codigo: "A1B2C3D4E5" });
    expect(c[2]).toMatchObject({ nombre: "Maga", fecha: null, codigo: null, pide: "Pide 1.000 puntos" });
    expect(c[3].pide).toBe("Pide 1.800 puntos y 60 días desde tu alta");
  });
  it("en el completo, el requisito es de entregables; el Club no lo ve", () => {
    expect(textoPide(TABLA[4], "completo")).toBe("Pide 2.500 puntos y 10 entregables aprobados");
    expect(textoPide(TABLA[4], "membresia")).toBe("Pide 2.500 puntos y 120 días desde tu alta");
    expect(textoPide(TABLA[1], "completo")).toBe("Pide 600 puntos");
  });
  it("la celebración usa el más alto si sube dos de golpe", () => {
    expect(masAlto([{ nivel: "explorador" }, { nivel: "mago" }, { nivel: "aprendiz" }])).toBe("mago");
    expect(masAlto([])).toBeNull();
  });
});

describe("Barra de experiencia", () => {
  it("de Maga (1.000) a Maestra (1.800) con 1.420 puntos: 52,5 %", () => {
    expect(porcentajeNivel(TABLA, "mago", 1420, 1800)).toBeCloseTo(52.5);
  });
  it("sin nivel cuenta desde 0; en el más alto, llena; con puntos de sobra pero sin requisito, no pasa de 100", () => {
    expect(porcentajeNivel(TABLA, null, 180, 300)).toBe(60);
    expect(porcentajeNivel(TABLA, "gran_maestro", 3000, null)).toBe(100);
    expect(porcentajeNivel(TABLA, "mago", 2000, 1800)).toBe(100);
  });
});

describe("Código del certificado", () => {
  it("10 caracteres hexadecimales; minúsculas y espacios se arreglan", () => {
    expect(codigoValido("A1B2C3D4E5")).toBe("A1B2C3D4E5");
    expect(codigoValido(" a1b2c3d4e5 ")).toBe("A1B2C3D4E5");
  });
  it("lo demás no se busca", () => {
    for (const malo of ["", "A1B2C3D4E", "A1B2C3D4E5F", "G1B2C3D4E5", "' or 1=1--", "../../x", null, 42]) expect(codigoValido(malo)).toBeNull();
  });
});

describe("Tabla de niveles (Panel → Ajustes)", () => {
  it("la del plan es válida y se queda igual", () => {
    const r = esquemaNiveles.safeParse(TABLA);
    expect(r.success).toBe(true);
    expect(r.data).toEqual(TABLA);
  });
  it("puntos que no suben, orden cambiado, nombre vacío o 4 niveles: no", () => {
    expect(esquemaNiveles.safeParse(TABLA.map((n, i) => (i === 2 ? { ...n, puntos: 500 } : n))).success).toBe(false);
    expect(esquemaNiveles.safeParse([TABLA[1], TABLA[0], ...TABLA.slice(2)]).success).toBe(false);
    expect(esquemaNiveles.safeParse(TABLA.map((n, i) => (i === 0 ? { ...n, f: " " } : n))).success).toBe(false);
    expect(esquemaNiveles.safeParse(TABLA.slice(0, 4)).success).toBe(false);
    expect(esquemaNiveles.safeParse(TABLA.map((n, i) => (i === 3 ? { ...n, dias_club: -1 } : n))).success).toBe(false);
  });
  it("un requisito a 0 se quita (sin requisito)", () => {
    const r = esquemaNiveles.parse(TABLA.map((n, i) => (i === 3 ? { ...n, entregables_completo: 0 } : n)));
    expect(r[3]).toEqual({ nivel: "maestro", m: "Maestro", f: "Maestra", puntos: 1800, dias_club: 60 });
  });
});

describe("Certificado en PDF", () => {
  const datos = { nombre: "Ana García Núñez", nivel: "mago" as const, nivelNombre: "Maga", fecha: "2027-01-15T15:00:00Z", codigo: "A1B2C3D4E5", sitio: "https://system.codigomaestria.com/" };
  it("textos: su nivel en su forma, fecha larga y enlace de verificación", () => {
    const t = textosCertificado(datos);
    expect(t.titulo).toBe("Certificado de Maga");
    expect(t.fecha).toBe("15 de enero de 2027");
    expect(t.verificar).toBe("https://system.codigomaestria.com/certificado/A1B2C3D4E5");
  });
  it("se genera un PDF de una página, con tildes, y pesa menos de 2 MB (límite del bucket)", async () => {
    const { crearPdfCertificado } = await import("../niveles/certificado-pdf");
    const bytes = await crearPdfCertificado(datos);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.length).toBeLessThan(2 * 1024 * 1024);
    const leido = await PDFDocument.load(bytes);
    expect(leido.getPageCount()).toBe(1);
    expect(leido.getTitle()).toBe("Certificado de Maga · Código Maestria");
    if (process.env.PDF_SALIDA) await writeFile(process.env.PDF_SALIDA, bytes);
  });
});

// Pruebas de la Fase 4 (B1) sin base de datos: envío y revisión de entregables, cuándo se puede enviar, rúbrica,
// pre-revisión del simulador y emails 9, 11 y 12. Lo de la base de datos está en supabase/pruebas/rls_alumnos.sql.
import { describe, expect, it, vi } from "vitest";
import {
  esquemaEnvio,
  esquemaPrerevision,
  esquemaRevision,
  mensajeDeError,
  puedeEnviar,
  RUBRICA_GENERICA,
  rubricaDe,
  separarEntrega,
  simularPrerevision,
} from "../entregables/reglas";
import { esquemaPeriodo, progresoNivel, soloConPuntos } from "../ranking";

vi.mock("server-only", () => ({}));

const CLASE = "6f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f";

describe("enviar un entregable", () => {
  it("acepta texto, enlace https:// o los dos", () => {
    expect(esquemaEnvio.safeParse({ claseId: CLASE, texto: "Mi tarea", enlace: "" }).data).toEqual({ claseId: CLASE, texto: "Mi tarea", enlace: null });
    expect(esquemaEnvio.safeParse({ claseId: CLASE, texto: "  ", enlace: " https://docs.google.com/d/1 " }).data)
      .toEqual({ claseId: CLASE, texto: null, enlace: "https://docs.google.com/d/1" });
  });
  it("pide al menos uno de los dos", () => {
    const r = esquemaEnvio.safeParse({ claseId: CLASE, texto: "   ", enlace: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/Escribe tu entregable/);
  });
  it("rechaza enlaces que no son https:// y textos de más de 10.000 caracteres", () => {
    for (const enlace of ["javascript:alert(1)", "http://web.com", "web.com"]) {
      expect(esquemaEnvio.safeParse({ claseId: CLASE, texto: "", enlace }).success, enlace).toBe(false);
    }
    expect(esquemaEnvio.safeParse({ claseId: CLASE, texto: "x".repeat(10001), enlace: "" }).success).toBe(false);
    expect(esquemaEnvio.safeParse({ claseId: "no-es-uuid", texto: "x", enlace: "" }).success).toBe(false);
  });
});

describe("una sola caja: texto o enlace", () => {
  it("solo un enlace https:// va como enlace; lo demás, como texto", () => {
    expect(separarEntrega("  https://docs.google.com/d/1  ")).toEqual({ texto: "", enlace: "https://docs.google.com/d/1" });
    expect(separarEntrega("Mi app: https://x.com")).toEqual({ texto: "Mi app: https://x.com", enlace: "" });
    expect(separarEntrega("http://x.com")).toEqual({ texto: "http://x.com", enlace: "" });
  });
});

describe("revisar un entregable", () => {
  it("aprobar no pide feedback; pedir cambios, sí", () => {
    const id = CLASE;
    expect(esquemaRevision.safeParse({ id, decision: "aprobado", feedback: "" }).success).toBe(true);
    expect(esquemaRevision.safeParse({ id, decision: "a_corregir", feedback: "  " }).success).toBe(false);
    expect(esquemaRevision.safeParse({ id, decision: "a_corregir", feedback: "Concreta el sistema" }).success).toBe(true);
  });
  it("no acepta otras decisiones", () => {
    expect(esquemaRevision.safeParse({ id: CLASE, decision: "enviado", feedback: "x" }).success).toBe(false);
  });
});

describe("cuándo se puede enviar (decisión de Cristian, 30 oct)", () => {
  it("la primera vez y después de «A corregir», sí", () => {
    expect(puedeEnviar([])).toEqual({ si: true });
    expect(puedeEnviar(["a_corregir", "a_corregir"])).toEqual({ si: true });
  });
  it("mientras uno espera revisión, no", () => {
    expect(puedeEnviar(["a_corregir", "enviado"])).toEqual({ si: false, motivo: "pendiente" });
  });
  it("tras «Aprobado», nunca", () => {
    expect(puedeEnviar(["a_corregir", "aprobado"])).toEqual({ si: false, motivo: "aprobado" });
  });
  it("traduce los errores de los triggers", () => {
    expect(mensajeDeError('P0001: ya_aprobado')?.codigo).toBe("ya_aprobado");
    expect(mensajeDeError("falta_feedback")?.mensaje).toMatch(/corregir/);
    expect(mensajeDeError("otra cosa")).toBeNull();
    expect(mensajeDeError(undefined)).toBeNull();
  });
});

describe("rúbrica y pre-revisión del simulador", () => {
  it("rúbrica vacía = la genérica", () => {
    expect(rubricaDe([])).toEqual(RUBRICA_GENERICA);
    expect(rubricaDe(null)).toEqual(RUBRICA_GENERICA);
    expect(rubricaDe(["Uno"])).toEqual(["Uno"]);
  });
  it("sin clave: cada criterio «sin evaluar (simulador)», con la forma que guarda la base de datos", () => {
    const p = simularPrerevision(["Dice qué herramienta", "Propone una app"]);
    expect(esquemaPrerevision.safeParse(p).success).toBe(true);
    expect(p.criterios.map((c) => c.valoracion)).toEqual(["sin_evaluar", "sin_evaluar"]);
    expect(p.criterios[0].nota).toMatch(/simulador/i);
  });
});

describe("ranking", () => {
  it("solo 7d, 30d o siempre", () => {
    expect(esquemaPeriodo.parse(undefined)).toBe("30d");
    expect(esquemaPeriodo.parse("7d")).toBe("7d");
    expect(esquemaPeriodo.parse("1 año")).toBe("30d");
  });
  it("sin alumnos con 0 puntos, tampoco tú (Cristian, 3 nov)", () => {
    const fila = (nombre: string, puntos: number, soy_yo = false) => ({ puesto: 1, nombre, foto_url: null, nivel: null, nivel_nombre: null, puntos, soy_yo });
    expect(soloConPuntos([fila("Ana G.", 50), fila("Tú", 0, true), fila("Luis P.", 0)]).map((f) => f.nombre)).toEqual(["Ana G."]);
    expect(soloConPuntos([fila("Tú", 10, true)])).toHaveLength(1);
  });
});

describe("emails 9, 11 y 12", async () => {
  const { email9, email11, email12, PLANTILLAS } = await import("../correo/plantillas");
  const sitio = "https://programa.test";

  it("están en la tabla de plantillas (la cola los encuentra por número)", () => {
    expect(PLANTILLAS[9]).toBe(email9);
    expect(PLANTILLAS[11]).toBe(email11);
    expect(PLANTILLAS[12]).toBe(email12);
  });
  it("11: el feedback del revisor sale escapado (no se cuela HTML) y con saltos de línea", () => {
    const e = email11(sitio, { nombre: "Ana", clase: "M01 · 01 · Clase", aprobado: false, feedback: "<script>x</script>\nOtra línea", enlace: "/classroom/m01/01#activo" });
    expect(e.html).not.toContain("<script>");
    expect(e.html).toContain("&lt;script&gt;x&lt;/script&gt;<br>Otra línea");
    expect(e.asunto).toMatch(/necesita cambios/);
    expect(e.html).toContain(`${sitio}/classroom/m01/01#activo`);
    expect(e.html).toContain("Dejar de recibir estos avisos");
  });
  it("11 aprobado y 9: asunto y enlace", () => {
    expect(email11(sitio, { nombre: "Ana", clase: "M01 · 01", aprobado: true, feedback: null, enlace: "/x" }).asunto).toBe("Entregable aprobado: M01 · 01");
    expect(email9(sitio, { nombre: "Ana", modulo: "M05 · Ventas", enlace: "/classroom/m05" }).html).toContain(`${sitio}/classroom/m05`);
  });
  it("12: el nombre del alumno escapado y el enlace a la bandeja", () => {
    const e = email12(sitio, { nombre: "Revisor", alumno: "<b>Luis</b>", clase: "M01 · 01", entregable: CLASE });
    expect(e.html).not.toContain("<b>Luis</b>");
    expect(e.html).toContain(`/admin/entregables?id=${CLASE}`);
  });
});

describe("texto de «Tu nivel»", async () => {
  const { textoFalta, comoSeGanan } = await import("../ranking");
  const base = { nivel: "mago", nombre: "Maga", siguiente: "Maestra", siguiente_nivel: "maestro", siguiente_puntos: 1800, faltan_dias: null };
  it("puntos y entregables que faltan (completo)", () => {
    expect(textoFalta({ ...base, puntos: 1420, faltan_puntos: 380, faltan_entregables: 3 })).toBe("1.420 / 1.800 · te faltan 380 puntos y 3 entregables aprobados para Maestra");
  });
  it("en el nivel más alto no hay siguiente", () => {
    expect(textoFalta({ ...base, puntos: 2600, siguiente: null, siguiente_puntos: null, faltan_puntos: 0, faltan_entregables: null })).toMatch(/nivel más alto/);
  });
  it("el Club no ve los puntos de entregables ni directos", () => {
    const p = { clase: 10, modulo: 50, entregable_enviado: 20, entregable_aprobado: 30, directo: 20 };
    expect(comoSeGanan(p, false).map((x) => x.texto)).toEqual(["Clase completada", "Módulo completo"]);
    expect(comoSeGanan(p, true)).toHaveLength(5);
  });
});

describe("Barra «Tú» del Ranking: progreso dentro de su nivel", () => {
  const niveles = [
    { nivel: "aprendiz", puntos: 300 }, { nivel: "explorador", puntos: 600 }, { nivel: "mago", puntos: 1000 },
    { nivel: "maestro", puntos: 1800 }, { nivel: "gran_maestro", puntos: 2500 },
  ];
  it("cuenta desde el mínimo de su nivel, no desde 0 (1.800 puntos recién llegado a Maestro: 0 %, no 72 %)", () => {
    expect(progresoNivel({ nivel: "maestro", puntos: 1800, siguiente_puntos: 2500 }, niveles)).toBe(0);
    expect(progresoNivel({ nivel: "maestro", puntos: 2150, siguiente_puntos: 2500 }, niveles)).toBe(50);
  });
  it("sin nivel todavía, desde 0; en el último nivel, 100", () => {
    expect(progresoNivel({ nivel: null, puntos: 150, siguiente_puntos: 300 }, niveles)).toBe(50);
    expect(progresoNivel({ nivel: "gran_maestro", puntos: 3000, siguiente_puntos: null }, niveles)).toBe(100);
  });
  it("con los puntos pero sin otro requisito (días, entregables), se queda en 100", () => {
    expect(progresoNivel({ nivel: "mago", puntos: 1900, siguiente_puntos: 1800 }, niveles)).toBe(100);
  });
});

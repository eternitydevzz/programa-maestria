// Pruebas de la Fase 5 (B2) sin base de datos: CSV para Excel, cifras de negocio, filtros de alumnos, catálogo de
// emails, textos editados (Ajustes → Emails) y plantillas 3, 13, 14, 15, 18 y 23. Lo de la base de datos, en rls_alumnos.sql.
import { describe, expect, it, vi } from "vitest";
import { EMAILS, esquemaTextos, esquemaTipoEditable } from "../correo/catalogo";
import { aCsv, celda, fechaCsv } from "../panel/csv";
import { contar, esquemaFiltro, etiquetaEstado, filtrar, type FilaAlumno } from "../panel/filtros";
import { alMes, negocio, tasaBajas, type FilaSuscripcion } from "../panel/negocio";

vi.mock("server-only", () => ({}));

describe("CSV para Excel", () => {
  it("empieza por el BOM, separa con «;» y termina las líneas con \\r\\n", () => {
    const csv = aCsv(["Nombre", "Plan"], [["Ana García", "Club"]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe("Nombre;Plan\r\nAna García;Club\r\n");
  });
  it("entrecomilla lo que lleva separador, comillas o saltos", () => {
    expect(celda('Dice "hola"; adiós', ";")).toBe('"Dice ""hola""; adiós"');
    expect(celda("línea 1\nlínea 2", ";")).toBe('"línea 1\nlínea 2"');
    expect(celda(null, ";")).toBe("");
    expect(celda(true, ";")).toBe("sí");
  });
  it("no deja que Excel ejecute fórmulas (=, +, -, @), salvo en números", () => {
    expect(celda("=HYPERLINK(\"x\")", ";")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(celda("@SUMA", ";")).toBe("'@SUMA");
    expect(celda(-5, ";")).toBe("-5");
  });
  it("fechas en hora de Nueva York", () => {
    expect(fechaCsv("2026-11-01T03:30:00Z")).toBe("2026-10-31 23:30");
    expect(fechaCsv(null)).toBe("");
  });
});

describe("cifras de negocio", () => {
  const s = (o: Partial<FilaSuscripcion>): FilaSuscripcion => ({ plan: "membresia", opcion: "club_mensual", periodo: "mensual", estado: "active", importe_centimos: 4700, cancela_al_final: false, ...o });
  it("MRR: el mensual entero, el anual entre 12; el completo y las canceladas no cuentan", () => {
    expect(alMes(s({}))).toBe(47);
    expect(alMes(s({ opcion: "club_anual", periodo: "anual", importe_centimos: 47000 }))).toBeCloseTo(39.17, 2);
    expect(alMes(s({ plan: "completo", opcion: "completo_3m", periodo: "plazos", importe_centimos: 70000 }))).toBe(0);
    expect(alMes(s({ estado: "canceled" }))).toBe(0);
    expect(alMes(s({ importe_centimos: null }))).toBe(47);
  });
  it("cancelaciones programadas: lo que dejará de entrar al mes", () => {
    const r = negocio([s({}), s({ cancela_al_final: true }), s({ cancela_al_final: true, opcion: "club_anual", periodo: "anual", importe_centimos: 47000 })]);
    expect(r).toEqual({ mrr: 133, clubPagando: 3, cancelanAlMes: 86, cancelan: 2 });
  });
  it("tasa de bajas con un decimal", () => {
    expect(tasaBajas(3, 68)).toBe(4.2);
    expect(tasaBajas(0, 0)).toBe(0);
  });
});

describe("filtros de alumnos", () => {
  const f = (o: Partial<FilaAlumno>): FilaAlumno => ({
    id: "x", nombre: "Ana García", email: "ana@ejemplo.com", foto_url: null, rol: "alumno", plan: "membresia", origen: "stripe", estado: "activo",
    fecha_alta: "", acceso_hasta: null, acceso_gratis: false, ultimo_acceso: null, email_rebota: false, semana: 1, avance: 0, puntos: 0,
    nivel: null, tiene_acceso: true, borrado_pedido: false, ...o,
  });
  const filas = [
    f({ id: "1" }), f({ id: "2", plan: "completo", nombre: "Luis Peña" }), f({ id: "3", estado: "aviso_impago" }), f({ id: "4", estado: "cancela_al_final" }),
    f({ id: "5", acceso_gratis: true }), f({ id: "6", estado: "pausado", tiene_acceso: false }), f({ id: "7", rol: "revisor", plan: null }),
  ];
  it("cuenta cada chip (el equipo no cuenta como alumno)", () => {
    expect(contar(filas)).toEqual({ todos: 6, club: 5, completo: 1, pago_fallido: 1, cancelan: 1, gratis: 1, sin_acceso: 1, equipo: 1 });
  });
  it("busca por nombre o email sin tildes", () => {
    expect(filtrar(filas, "todos", "pena").map((x) => x.id)).toEqual(["2"]);
    expect(filtrar(filas, "equipo").map((x) => x.id)).toEqual(["7"]);
  });
  it("un filtro desconocido es «todos» y la etiqueta sigue a la maqueta", () => {
    expect(esquemaFiltro.parse("raro")).toBe("todos");
    expect(etiquetaEstado(filas[2])).toEqual({ texto: "Pago fallido", color: "rojo" });
    expect(etiquetaEstado(filas[5])).toEqual({ texto: "Sin acceso", color: "gris" });
  });
});

describe("Ajustes → Emails", async () => {
  const { componer, PLANTILLAS, sustituir } = await import("../correo/plantillas");
  const sitio = "https://programa.test";

  it("están los 23 del plan, el 24 (ya tienes cuenta, 1 nov) y el 25 (contrato firmado, 27 nov); cada editable tiene su plantilla", () => {
    expect(EMAILS.map((e) => e.tipo)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    for (const e of EMAILS.filter((x) => x.editable)) expect(PLANTILLAS[e.tipo as keyof typeof PLANTILLAS], String(e.tipo)).toBeTypeOf("function");
    expect(esquemaTipoEditable.safeParse(1).success).toBe(false);
    expect(esquemaTipoEditable.safeParse(13).success).toBe(true);
  });
  it("sin textos editados, sale el de siempre", () => {
    const e = componer(13, sitio, { nombre: "Ana" }, null);
    expect(e.asunto).toBe("Te echamos de menos en Código Maestria");
  });
  it("con textos editados: cambia asunto, título, texto y botón; el enlace y el pie se quedan; {nombre} se sustituye", () => {
    const e = componer(13, sitio, { nombre: "Ana" }, { asunto: "¡{nombre}, vuelve!", titulo: "Hola {nombre}", texto: "Primer párrafo.\n\nSegundo <b>párrafo</b>.", boton: "Volver" });
    expect(e.asunto).toBe("¡Ana, vuelve!");
    expect(e.html).toContain(">Hola Ana<");
    expect(e.html).toContain("Segundo &lt;b&gt;párrafo&lt;/b&gt;.");   // texto plano: nada de HTML del panel
    expect(e.html).toContain(`href="${sitio}/inicio"`);
    expect(e.html).toContain("Volver →");
    expect(e.html).toContain("Dejar de recibir estos avisos");
    expect(e.texto).toContain("Segundo <b>párrafo</b>.");
  });
  it("el código del email 19 se queda aunque se edite el texto", () => {
    const e = componer(19, sitio, { nombre: "Ana", codigo: "482915" }, { texto: "Tu código, {nombre}:" });
    expect(e.html).toContain("482915");
    expect(e.html).toContain("Tu código, Ana:");
  });
  it("una variable que no existe se deja tal cual", () => {
    expect(sustituir({ titulo: "Hola {nombre} {nada}" }, { nombre: "Ana" }).titulo).toBe("Hola Ana {nada}");
  });
  it("los campos tienen tope y lo vacío no cuenta", () => {
    expect(esquemaTextos.parse({ asunto: "  ", titulo: "Hola" })).toEqual({ asunto: undefined, titulo: "Hola", texto: undefined, boton: undefined });
    expect(esquemaTextos.safeParse({ boton: "x".repeat(41) }).success).toBe(false);
  });
  it("plantillas nuevas: 3 (con su enlace), 14 (3 ofertas), 15, 18 y 23", () => {
    const e3 = componer(3, sitio, { nombre: "Laura", rol: "revisora", enlace: "https://programa.test/auth/confirmar?token_hash=abc&type=invite" });
    expect(e3.html).toContain("token_hash=abc");
    expect(e3.asunto).not.toBe(componer(19, sitio, { nombre: "L", codigo: "1" }).asunto);
    const e14 = componer(14, sitio, { nombre: "Ana", dias: 7, accesoHasta: "2026-12-01T12:00:00Z", agenda: "https://agenda.test/x" });
    expect(e14.asunto).toBe("Tu programa completo termina en 7 días");
    for (const u of ["/planes#pagar", "https://agenda.test/x"]) expect(e14.html).toContain(u);
    expect(componer(15, sitio, { nombre: "Ana" }).html).toContain(`${sitio}/planes`);
    expect(componer(18, sitio, { nombre: "Ana", accesoHasta: "2026-12-01T12:00:00Z" }).html).toContain("1 de diciembre");
    expect(componer(23, sitio, { nombre: "<b>Ana</b>" }).html).not.toContain("<b>Ana</b>");
  });
});

describe("cuándo toca cada aviso (crons)", async () => {
  const { avisoFinCompleto, avisoFinGratis, rachaInactiva } = await import("../correo/reglas-avisos");
  const ahora = Date.UTC(2026, 10, 1, 12);
  const en = (dias: number) => new Date(ahora + dias * 86_400_000).toISOString();
  it("email 14: el envío de 15 días y el de 7, con los días que quedan", () => {
    expect(avisoFinCompleto(en(20), ahora)).toBeNull();
    expect(avisoFinCompleto(en(15), ahora)).toEqual({ envio: "15", dias: 15 });
    expect(avisoFinCompleto(en(10.5), ahora)).toEqual({ envio: "15", dias: 11 });
    expect(avisoFinCompleto(en(7), ahora)).toEqual({ envio: "7", dias: 7 });
    expect(avisoFinCompleto(en(-1), ahora)).toBeNull();
  });
  it("email 18: solo en los 7 últimos días del acceso gratis", () => {
    expect(avisoFinGratis(en(8), ahora)).toBe(false);
    expect(avisoFinGratis(en(6), ahora)).toBe(true);
    expect(avisoFinGratis(en(-1), ahora)).toBe(false);
  });
  it("email 13: 7 días sin entrar, una vez por racha (la racha = el día de su último acceso)", () => {
    expect(rachaInactiva(en(-6), ahora)).toBeNull();
    expect(rachaInactiva(en(-7), ahora)).toBe("2026-10-25");
    expect(rachaInactiva(null, ahora)).toBeNull();
  });
});

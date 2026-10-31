// Pruebas de la Fase 7 (B3) sin base de datos: la serie L/X/V en hora de Nueva York (con el cambio de horario), la hora
// en Madrid y en México, la ventana de «Unirme», Google Calendar y los esquemas. Lo de la base de datos, en rls_alumnos.sql.
import { describe, expect, it } from "vitest";
import { enlaceGoogle, enZona, esquemaDirecto, esquemaUnirme, serie, ventana, zonaValida } from "../directos/horario";

describe("serie L/X/V a las 7 PM de Nueva York", () => {
  const cfg = { dias: [1, 3, 5], hora: "19:00" };
  it("3 directos por semana, en los días L, X y V", () => {
    const s = serie("2026-10-26", 2, cfg);   // lunes 26 oct
    expect(s).toHaveLength(6);
    expect(s.map((d) => new Date(d.getTime() - 5 * 3600_000).getUTCDay())).toEqual([1, 3, 5, 1, 3, 5]);
  });
  it("antes del cambio de hora (EDT, UTC-4) es 23:00 UTC; después (EST, UTC-5), 00:00 UTC del día siguiente", () => {
    const s = serie("2026-10-30", 1, cfg);   // viernes 30 oct y lunes 2 nov (el cambio es el 1 nov)
    expect(s[0].toISOString()).toBe("2026-10-30T23:00:00.000Z");
    expect(s[1].toISOString()).toBe("2026-11-03T00:00:00.000Z");
  });
});

describe("la hora en la zona del alumno", () => {
  it("México (UTC-6 todo el año): 17:00 antes del cambio de Nueva York y 18:00 después", () => {
    expect(enZona("2026-10-30T23:00:00.000Z", "America/Mexico_City").hora).toBe("17:00");
    expect(enZona("2026-11-03T00:00:00.000Z", "America/Mexico_City")).toMatchObject({ hora: "18:00", dia: "lunes, 2 de noviembre", clave: "2026-11-02" });
  });
  it("Madrid (ya en horario de invierno desde el 25 oct): 00:00 y 01:00 del día siguiente", () => {
    expect(enZona("2026-10-30T23:00:00.000Z", "Europe/Madrid")).toMatchObject({ hora: "00:00", dia: "sábado, 31 de octubre" });
    expect(enZona("2026-11-03T00:00:00.000Z", "Europe/Madrid")).toMatchObject({ hora: "01:00", dia: "martes, 3 de noviembre" });
  });
  it("una zona que no existe se detecta", () => {
    expect(zonaValida("Europe/Madrid")).toBe(true);
    expect(zonaValida("Marte/Base")).toBe(false);
  });
});

describe("«Unirme»: 10 minutos antes y hasta el final", () => {
  const inicio = "2026-11-03T00:00:00.000Z";
  const t = new Date(inicio).getTime();
  it("pronto, abierta y terminado", () => {
    expect(ventana(inicio, 60, t - 11 * 60_000)).toBe("pronto");
    expect(ventana(inicio, 60, t - 10 * 60_000)).toBe("abierta");
    expect(ventana(inicio, 60, t + 59 * 60_000)).toBe("abierta");
    expect(ventana(inicio, 60, t + 60 * 60_000)).toBe("terminado");
  });
});

describe("Google Calendar y validaciones", () => {
  it("el enlace lleva la hora en UTC", () => {
    const u = new URL(enlaceGoogle("Ventas", "2026-11-03T00:00:00.000Z", 60));
    expect(u.searchParams.get("dates")).toBe("20261103T000000Z/20261103T010000Z");
  });
  it("lo que quiere ver: de 3 a 500 caracteres", () => {
    expect(esquemaUnirme.safeParse({ que_quiere_ver: "ab" }).success).toBe(false);
    expect(esquemaUnirme.safeParse({ que_quiere_ver: "  Cierres por WhatsApp  " }).data?.que_quiere_ver).toBe("Cierres por WhatsApp");
  });
  it("un directo: el enlace de la sala solo https:// (o vacío = el de Ajustes)", () => {
    const base = { titulo: "Q&A", tipo: "semanal", host: "", fecha: "2026-11-02", hora: "19:00", duracion_min: "60", modulo_id: "", descripcion: "" };
    expect(esquemaDirecto.parse({ ...base, enlace_sala: "" }).enlace_sala).toBeNull();
    expect(esquemaDirecto.safeParse({ ...base, enlace_sala: "javascript:alert(1)" }).success).toBe(false);
    expect(esquemaDirecto.safeParse({ ...base, enlace_sala: "", hora: "25:00" }).success).toBe(false);
  });
});

describe("Panel → Sistemas: guía por pasos", async () => {
  const { aId, esquemaOrden, esquemaSistema, limpiarHtml } = await import("../sistemas/guia");
  it("el HTML de la guía: solo <b>, <code> y <a href=https>", () => {
    expect(limpiarHtml('Usa <b>Node</b> y <code>npm</code>. <script>alert(1)</script><img src=x onerror=alert(1)>')).toBe("Usa <b>Node</b> y <code>npm</code>. alert(1)");
    expect(limpiarHtml('<a href="https://nodejs.org" onclick="x()">Node</a>')).toBe('<a href="https://nodejs.org" target="_blank" rel="noopener noreferrer">Node</a>');
    expect(limpiarHtml('<a href="javascript:alert(1)">mal</a>')).toBe("mal</a>");
    expect(limpiarHtml('<B onmouseover="x">ok</B>')).toBe("<b>ok</b>");
  });
  const base = {
    id: null, slug: "jarvis-os", titulo: "Jarvis OS", resumen: "Tu asistente en WhatsApp con Claude.", nivel: "Intermedio", plataforma: "Mac",
    tiempo_instalacion: "30 min", stack: ["Claude Code"], repo_nombre: "jarvis-os",
    guia: { resumen: "R", pasos: [{ id: "paso-1", h: "Instala", porque: "Porque <script>x</script>sí", prompt: "Instala <b>esto</b> tal cual" }], siFalla: "", reglas: [] },
  };
  it("valida el sistema y limpia los textos (el prompt se queda tal cual)", () => {
    const r = esquemaSistema.parse(base);
    expect(r.guia.pasos[0].porque).toBe("Porque xsí");
    expect(r.guia.pasos[0].prompt).toBe("Instala <b>esto</b> tal cual");
    expect(esquemaSistema.safeParse({ ...base, slug: "Jarvis OS" }).success).toBe(false);
    expect(esquemaSistema.safeParse({ ...base, guia: { ...base.guia, pasos: [{ ...base.guia.pasos[0], prompt: "" }] } }).success).toBe(false);
  });
  it("ordenar sin repetidos; id de un paso desde su título", () => {
    const u = "6f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f";
    expect(esquemaOrden.safeParse([u, u]).success).toBe(false);
    expect(aId("Prepara tu Mac (1ª vez)")).toBe("prepara-tu-mac-1-vez");
  });
});

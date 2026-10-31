// Fase L · L3 (31 oct): lo que se prueba sin servidor. El resto (topes, zona en la base, perfil, pausado, limpieza) está en
// supabase/pruebas/rls_seguridad.sql.
import { describe, expect, it } from "vitest";
import { zonaDelNavegador } from "@/lib/directos/horario";
import { MAX_AYUDAS, esquemaPeticion } from "@/lib/simulador/reglas";

describe("zona horaria del navegador (L3.2)", () => {
  it("acepta los nombres de zona que da Intl", () => {
    expect(zonaDelNavegador("Europe/Madrid")).toBe("Europe/Madrid");
    expect(zonaDelNavegador("America/Argentina/Buenos_Aires")).toBe("America/Argentina/Buenos_Aires");
    expect(zonaDelNavegador("America/Mexico_City")).toBe("America/Mexico_City");
    expect(zonaDelNavegador("UTC")).toBe("UTC");
    expect(zonaDelNavegador(" America/New_York ")).toBe("America/New_York");
  });
  it("rechaza desfases, zonas inventadas y lo que no es texto", () => {
    expect(zonaDelNavegador("+02:00")).toBeNull();
    expect(zonaDelNavegador("Marte/Olimpo")).toBeNull();
    expect(zonaDelNavegador("Europe/Madrid; drop table perfiles")).toBeNull();
    expect(zonaDelNavegador("")).toBeNull();
    expect(zonaDelNavegador(null)).toBeNull();
    expect(zonaDelNavegador(42)).toBeNull();
    expect(zonaDelNavegador(`Europe/${"a".repeat(80)}`)).toBeNull();
  });
});

describe("ayudas del Simulador (L3.1)", () => {
  it("el tope es 3, como el check de simulador_llamadas.ayudas", () => {
    expect(MAX_AYUDAS).toBe(3);
  });
  it("pedir ayuda solo lleva el id de la llamada (el alumno no manda cuántas lleva)", () => {
    const p = esquemaPeticion.safeParse({ accion: "ayuda", llamadaId: "8a06c1f0-3c1c-4bec-97b1-1bf48a1904e9", ayudas: 0 });
    expect(p.success && "ayudas" in p.data).toBe(false);
  });
});

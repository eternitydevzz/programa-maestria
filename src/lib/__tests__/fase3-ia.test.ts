// Pruebas de la Fase 3 · entrega 3 sin base de datos ni clave: diferencias de «Generar con IA», bloques elegidos,
// coste estimado (IA y Bunny) y la plantilla creadora de skills.
import { describe, expect, it } from "vitest";
import { esquemaSkill } from "../contenido/editor";
import { crearDesdePlantilla, esquemaPlantilla, nombreSkill } from "../contenido/plantilla-skill";
import { diferencias, diferenciasTexto, hayCambios, lineasDeBloque } from "../ia/diferencias";
import { esquemaBloques, esquemaDeBloques, soloBloques, validarBloques } from "../ia/esquemas";
import { costeBunny, estimarGeneracion, formatoDolares } from "../ia/estimacion";
import { simularGeneracion } from "../ia/simulador";

const TRANSCRIPCION = `Hola, en esta clase vamos a instalar Claude Code en tu ordenador. Primero abre la terminal y comprueba que tienes Node instalado.
Después ejecuta el comando de instalación y espera a que termine. Cuando acabe, entra en la carpeta de tu proyecto y escribe claude.`;

const texto = (t: { tipo: string; texto: string }[], tipo: string) => t.filter((x) => x.tipo === tipo).map((x) => x.texto).join("");

describe("diferencias entre lo que hay y lo que propone la IA", () => {
  it("dos textos iguales no tienen cambios", () => {
    const d = diferenciasTexto("Hola mundo.", "Hola mundo.");
    expect(hayCambios(d)).toBe(false);
    expect(texto(d, "igual")).toBe("Hola mundo.");
  });
  it("marca solo lo añadido (los signos van aparte: «terminal.» y «terminal ahora.» comparten «terminal» y el punto)", () => {
    const d = diferenciasTexto("Abre la terminal.", "Abre la terminal ahora.");
    expect(texto(d, "mas").trim()).toBe("ahora");
    expect(texto(d, "menos")).toBe("");
  });
  it("marca lo cambiado: sale lo viejo y entra lo nuevo", () => {
    const d = diferenciasTexto("Instala Node primero.", "Instala Python primero.");
    expect(texto(d, "menos")).toBe("Node");
    expect(texto(d, "mas")).toBe("Python");
  });
  it("de vacío a texto: todo es nuevo", () => {
    const d = diferenciasTexto("", "Texto nuevo");
    expect(texto(d, "mas")).toBe("Texto nuevo");
    expect(texto(d, "menos")).toBe("");
  });
  it("de texto a vacío: todo se quita", () => {
    expect(texto(diferenciasTexto("Se va", ""), "menos")).toBe("Se va");
  });
  it("por líneas: un paso añadido y uno quitado, el resto igual", () => {
    const d = diferencias(["Paso 1", "Paso 2", "Paso 3"], ["Paso 1", "Paso 3", "Paso 4"]);
    expect(d).toEqual([
      { tipo: "igual", texto: "Paso 1" },
      { tipo: "menos", texto: "Paso 2" },
      { tipo: "igual", texto: "Paso 3" },
      { tipo: "mas", texto: "Paso 4" },
    ]);
  });
  it("textos enormes no cuelgan el navegador: se comparan enteros (todo fuera, todo nuevo)", () => {
    const a = Array.from({ length: 5000 }, (_, i) => `a${i}`);
    const b = Array.from({ length: 5000 }, (_, i) => `b${i}`);
    const d = diferencias(a, b);
    expect(d.filter((x) => x.tipo === "menos")).toHaveLength(5000);
    expect(d.filter((x) => x.tipo === "mas")).toHaveLength(5000);
  });
  it("cada bloque se pasa a líneas comparables", () => {
    const g = simularGeneracion("Instalar Claude Code", TRANSCRIPCION);
    expect(lineasDeBloque("checklist", g.checklist)).toEqual(g.checklist);
    expect(lineasDeBloque("resumen", null)).toEqual([]);
    expect(lineasDeBloque("prompts", g.prompts)[0]).toMatch(/^Repasar «Instalar Claude Code»: /);
    expect(lineasDeBloque("diagrama", g.diagrama)).toContain("Instalar Claude Code → Hola, en esta clase vamos a instalar Claude Code en tu ordenador.");
    expect(lineasDeBloque("faq", g.faq)[0]).toMatch(/^P: ¿De qué trata/);
  });
});

describe("generar solo los bloques elegidos", () => {
  it("acepta los 7 bloques del JSON y nada más (la skill no la propone la IA)", () => {
    expect(esquemaBloques.safeParse(["resumen", "faq"]).success).toBe(true);
    expect(esquemaBloques.safeParse(["skill"]).success).toBe(false);
    expect(esquemaBloques.safeParse([]).success).toBe(false);
  });
  it("el esquema para la IA pide solo esos bloques", () => {
    const e = esquemaDeBloques(["resumen", "checklist"]);
    expect(Object.keys(e.shape).sort()).toEqual(["checklist", "resumen"]);
  });
  it("soloBloques recorta el JSON del simulador y sigue siendo válido", () => {
    const g = soloBloques(simularGeneracion("Clase", TRANSCRIPCION), ["diagrama", "faq"]);
    expect(Object.keys(g).sort()).toEqual(["diagrama", "faq"]);
    expect(validarBloques(["diagrama", "faq"]).safeParse(g).success).toBe(true);
  });
  it("la validación final sigue rechazando una flecha a un recuadro que no existe", () => {
    const g = soloBloques(simularGeneracion("Clase", TRANSCRIPCION), ["diagrama"]);
    const mala = { diagrama: { ...g.diagrama!, flechas: [{ de: "inicio", a: "no-existe" }] } };
    expect(validarBloques(["diagrama"]).safeParse(mala).success).toBe(false);
  });
});

describe("coste estimado (aproximado: caracteres / 4)", () => {
  it("con el simulador siempre cuesta 0", () => {
    expect(estimarGeneracion("simulador", 100_000, ["resumen", "faq"]).coste).toBe(0);
  });
  it("con Sonnet 5.5 sube con la transcripción y con los bloques", () => {
    const corta = estimarGeneracion("claude-sonnet-5-5", 4_000, ["resumen"]);
    const larga = estimarGeneracion("claude-sonnet-5-5", 400_000, ["resumen"]);
    const todo = estimarGeneracion("claude-sonnet-5-5", 4_000, ["resumen", "tu_tarea", "checklist", "rubrica", "prompts", "diagrama", "faq"]);
    expect(corta.tokensIn).toBeGreaterThan(1_000);
    expect(larga.coste).toBeGreaterThan(corta.coste);
    expect(todo.tokensOut).toBeGreaterThan(corta.tokensOut);
  });
  it("100.000 caracteres ≈ 25.000 tokens de entrada (más las instrucciones)", () => {
    const e = estimarGeneracion("claude-sonnet-5-5", 100_000, ["resumen"]);
    expect(e.tokensIn - estimarGeneracion("claude-sonnet-5-5", 0, ["resumen"]).tokensIn).toBe(25_000);
  });
  it("Bunny: $0,10 por minuto (18 min = $1,80, como en la maqueta); sin duración, nada", () => {
    expect(costeBunny(18)).toBe(1.8);
    expect(costeBunny(null)).toBeNull();
    expect(formatoDolares(1.8)).toBe("$1,80");
    expect(formatoDolares(0)).toBe("$0");
    expect(formatoDolares(0.004)).toBe("menos de $0,01");
  });
});

describe("plantilla creadora de skills", () => {
  const datos = {
    nombre: "Revisar mi oferta",
    paraQue: "Revisa una oferta de servicios de IA y propone cómo mejorarla",
    cuando: "el alumno pegue su oferta y pida revisarla",
    pasos: "Lee la oferta entera.\nSeñala lo que no se entiende.\n\nPropón una versión mejor.",
    ejemplo: "Oferta: «Instalo chatbots». Resultado: una oferta con precio, plazo y resultado.",
  };
  const s = crearDesdePlantilla(datos);

  it("el nombre de la skill va en minúsculas, sin tildes y con guiones", () => {
    expect(nombreSkill("Revisar mi oferta: versión 2")).toBe("revisar-mi-oferta-version-2");
    expect(nombreSkill("¡¡¡")).toBe("skill");
  });
  it("SKILL.md con cabecera name/description, pasos numerados y ejemplo", () => {
    expect(s.skill_md).toMatch(/^---\nname: revisar-mi-oferta\ndescription: /);
    expect(s.skill_md).toContain("Úsala siempre que el alumno pegue su oferta y pida revisarla.");
    expect(s.skill_md).toContain("1. Lee la oferta entera.\n2. Señala lo que no se entiende.\n3. Propón una versión mejor.");
    expect(s.skill_md).toContain("## Ejemplo");
  });
  it("una descripción con «: » va entre comillas para que la cabecera siga siendo válida", () => {
    const r = crearDesdePlantilla({ ...datos, paraQue: "Ojo: revisa ofertas" });
    expect(r.skill_md).toMatch(/\ndescription: "Ojo: revisa ofertas\./);
  });
  it("también da el texto para pegar en Claude, y los dos pasan la validación del editor", () => {
    expect(s.formato).toBe("ambos");
    expect(s.texto_pegar).toContain("Sigue estos pasos:");
    expect(esquemaSkill.safeParse(s).success).toBe(true);
  });
  it("sin ejemplo no sale la sección Ejemplo", () => {
    expect(crearDesdePlantilla({ ...datos, ejemplo: "" }).skill_md).not.toContain("## Ejemplo");
  });
  it("pide nombre, para qué sirve, cuándo usarla y al menos un paso", () => {
    expect(esquemaPlantilla.safeParse({ ...datos, pasos: " \n " }).success).toBe(false);
    expect(esquemaPlantilla.safeParse({ ...datos, nombre: "" }).success).toBe(false);
    expect(esquemaPlantilla.safeParse(datos).success).toBe(true);
  });
});

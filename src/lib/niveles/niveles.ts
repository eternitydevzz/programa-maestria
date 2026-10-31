// Niveles y certificados (Fase 8): lo que no decide la base de datos. El nivel de cada alumno lo calcula nivel_alumno()
// (SQL, 0503) y los certificados los crea revisar_nivel() (1001); aquí solo se nombran, se ordenan para la colección
// del Perfil, se valida la tabla que edita el admin y el código que llega por la URL. Sin dependencias de servidor.
import { z } from "zod";
import { CLAVES_NIVEL, type ClaveNivel } from "./insignias";

// Una fila de ajustes.niveles
export type FilaNivel = { nivel: ClaveNivel; m: string; f: string; puntos: number; entregables_completo?: number; dias_club?: number };
export type CertificadoAlumno = { nivel: ClaveNivel; codigo: string; fecha: string; celebrado?: boolean };
export type PiezaColeccion = { clave: ClaveNivel; nombre: string; puntos: number; tiene: boolean; fecha: string | null; codigo: string | null; pide: string };

const formato = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const cifra = (n: number) => formato.format(n);

export const nombreNivel = (fila: Pick<FilaNivel, "m" | "f">, femenino: boolean): string => (femenino ? fila.f : fila.m);

// «19 nov 2026» en la zona del alumno
export function fechaCorta(iso: string, zona = "America/New_York"): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: zona }).replace(".", "");
}
// «19 de noviembre de 2026» (certificado y verificación)
export function fechaLarga(iso: string, zona = "America/New_York"): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: zona });
}

// Lo que pide un nivel que aún no tiene, según su plan: «Pide 1.800 puntos y 5 entregables aprobados»
export function textoPide(fila: FilaNivel, plan: "membresia" | "completo" | null): string {
  const extra =
    plan === "completo" && fila.entregables_completo
      ? ` y ${fila.entregables_completo} ${fila.entregables_completo === 1 ? "entregable aprobado" : "entregables aprobados"}`
      : plan === "membresia" && fila.dias_club
        ? ` y ${fila.dias_club} días desde tu alta`
        : "";
  return `Pide ${cifra(fila.puntos)} puntos${extra}`;
}

// La colección del Perfil: los 5 niveles en orden, con su certificado si lo tiene (los que faltan, en gris)
export function coleccion(tabla: FilaNivel[], certificados: CertificadoAlumno[], femenino: boolean, plan: "membresia" | "completo" | null, zona?: string): PiezaColeccion[] {
  return tabla.map((fila) => {
    const c = certificados.find((x) => x.nivel === fila.nivel);
    return {
      clave: fila.nivel,
      nombre: nombreNivel(fila, femenino),
      puntos: fila.puntos,
      tiene: Boolean(c),
      fecha: c ? fechaCorta(c.fecha, zona) : null,
      codigo: c?.codigo ?? null,
      pide: textoPide(fila, plan),
    };
  });
}

// El nivel más alto de una lista de certificados (para la celebración: si sube dos de golpe, se celebra el último)
export function masAlto(certificados: Pick<CertificadoAlumno, "nivel">[]): ClaveNivel | null {
  let mejor = -1;
  for (const c of certificados) mejor = Math.max(mejor, CLAVES_NIVEL.indexOf(c.nivel));
  return mejor >= 0 ? CLAVES_NIVEL[mejor] : null;
}

// Código del certificado: 10 caracteres hexadecimales en mayúsculas (el default de la tabla). Lo demás no se busca
export function codigoValido(codigo: unknown): string | null {
  if (typeof codigo !== "string") return null;
  const c = codigo.trim().toUpperCase();
  return /^[0-9A-F]{10}$/.test(c) ? c : null;
}

// Panel → Ajustes → Niveles: los 5, en su orden, con nombres cortos y puntos crecientes. Los requisitos extra solo en
// Maestro y Gran Maestro (los que tiene el plan); 0 o vacío = sin requisito.
const nombreCorto = z.string().trim().min(2, "Pon un nombre de al menos 2 letras").max(30, "El nombre es demasiado largo");
const requisito = z.number().int().min(0).max(1000).optional();
export const esquemaNiveles = z
  .array(
    z.object({
      nivel: z.enum(CLAVES_NIVEL as [ClaveNivel, ...ClaveNivel[]]),
      m: nombreCorto,
      f: nombreCorto,
      puntos: z.number().int().min(1, "Los puntos tienen que ser 1 o más").max(1_000_000),
      entregables_completo: requisito,
      dias_club: requisito,
    }),
  )
  .length(5, "Tienen que ser los 5 niveles")
  .superRefine((filas, ctx) => {
    filas.forEach((f, i) => {
      if (f.nivel !== CLAVES_NIVEL[i]) ctx.addIssue({ code: "custom", message: "Los niveles van en su orden" });
      if (i > 0 && f.puntos <= filas[i - 1].puntos) ctx.addIssue({ code: "custom", message: `${f.m} tiene que pedir más puntos que ${filas[i - 1].m}` });
    });
  })
  .transform((filas) =>
    filas.map(({ entregables_completo, dias_club, ...resto }) => ({
      ...resto,
      ...(entregables_completo ? { entregables_completo } : {}),
      ...(dias_club ? { dias_club } : {}),
    })),
  );

// Textos del certificado (PDF): una línea cada uno
export function textosCertificado(d: { nombre: string; nivelNombre: string; fecha: string; codigo: string; sitio: string }) {
  return {
    etiqueta: "CERTIFICADO DE NIVEL",
    titulo: `Certificado de ${d.nivelNombre}`,
    otorgado: "Código Maestria certifica que",
    nombre: d.nombre,
    motivo: `ha alcanzado el nivel ${d.nivelNombre} en el programa para Vender Sistemas IA en USA.`,
    fecha: fechaLarga(d.fecha),
    codigo: `Código ${d.codigo}`,
    verificar: `${d.sitio.replace(/\/$/, "")}/certificado/${d.codigo}`,
  };
}

// Barra de experiencia: % recorrido desde el nivel actual (o desde 0) hasta el siguiente; 100 en el más alto
export function porcentajeNivel(tabla: Pick<FilaNivel, "nivel" | "puntos">[], nivel: string | null, puntos: number, siguientePuntos: number | null): number {
  if (siguientePuntos === null) return 100;
  const desde = tabla.find((n) => n.nivel === nivel)?.puntos ?? 0;
  if (siguientePuntos <= desde) return 100;
  return Math.max(0, Math.min(100, ((puntos - desde) / (siguientePuntos - desde)) * 100));
}

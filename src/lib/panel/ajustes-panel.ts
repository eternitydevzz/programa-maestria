// Panel → Ajustes (plan §8.8): planes y pagos, puntos, directos y popup de subir de plan. Sin dependencias de servidor:
// se prueba con Vitest y lo usan el formulario (cliente) y la acción (servidor).
import { z } from "zod";
import { enlaceHttps } from "@/lib/validacion";

// Agenda de la Biblioteca (mismo calendario de GHL); Programa usa su propio utm_source para entrar en la rama
// BIBLIOTECA del workflow y distinguirse (decisión 33). Valor de siempre si falta ajustes.popup_subir_plan.
export const AGENDA_POR_DEFECTO = "https://api.leadconnectorhq.com/widget/booking/X7qpsbS2ChORZkwO4O3f?utm_source=agenda-biblioteca-programa";

const texto = (max: number) => z.string().trim().min(1, "No dejes textos vacíos").max(max, `Como mucho ${max} caracteres`);

// Popup de subir de plan (§7.17): la pieza 1280×720 (etiqueta, título con su parte en negrita, texto y 4 extras), el
// título y el texto de debajo, la nota y el enlace de «Agendar llamada». Los iconos de los extras van fijos por orden.
export const esquemaPopup = z.object({
  etiqueta: texto(40),
  titulo: texto(80),
  titulo_negrita: z.string().trim().max(80, "Como mucho 80 caracteres"),
  texto: texto(240),
  extras: z.array(z.object({ titulo: texto(40), detalle: texto(60) })).length(4, "Son 4 extras"),
  titulo_candado: texto(80),
  texto_candado: texto(240),
  nota: z.string().trim().max(60, "Como mucho 60 caracteres"),
  agenda: enlaceHttps,
});
export type PopupSubirPlan = z.infer<typeof esquemaPopup>;

export const POPUP_POR_DEFECTO: PopupSubirPlan = {
  etiqueta: "Programa completo",
  titulo: "No veas 1.000 horas:",
  titulo_negrita: "dale 1.000 horas a la IA",
  texto: "Todo lo que necesitas para vender Sistemas IA en USA, con directos, revisión y los 9 Sistemas.",
  extras: [
    { titulo: "Todos los episodios", detalle: "Sin candados en ningún módulo" },
    { titulo: "Los 9 Sistemas", detalle: "Repos privados de GitHub con su guía" },
    { titulo: "Directos L · X · V", detalle: "7 PM, hora de Nueva York" },
    { titulo: "Entregables revisados", detalle: "Feedback del equipo" },
  ],
  titulo_candado: "está en el programa completo",
  texto_candado: "Tu progreso se mantiene. Al pasar, se cancela tu Club y se te descuenta lo que pagaste del último mes.",
  nota: "Pago seguro con Stripe",
  agenda: AGENDA_POR_DEFECTO,
};

// Lo guardado encima de los valores de siempre (si una clave falta o no es válida, sale la de siempre)
export function popupConDefecto(guardado: unknown): PopupSubirPlan {
  const x = esquemaPopup.safeParse({ ...POPUP_POR_DEFECTO, ...((guardado ?? {}) as object) });
  return x.success ? x.data : POPUP_POR_DEFECTO;
}

const entero = (max: number) => z.number().int("Pon un número entero").min(0, "No puede ser negativo").max(max, `Como mucho ${max}`);

// Puntos por acción (trigger dar_puntos lee ajustes.puntos: valor ->> motivo)
export const MOTIVOS_PUNTOS = [
  { clave: "clase", texto: "Clase completada" },
  { clave: "modulo", texto: "Módulo completado" },
  { clave: "entregable_enviado", texto: "Entregable enviado" },
  { clave: "entregable_aprobado", texto: "Entregable aprobado" },
  { clave: "directo", texto: "Entrar a un directo" },
  { clave: "publicacion", texto: "Publicación en la comunidad (hasta 3 al día)" },
  { clave: "comentario", texto: "Comentario en la comunidad (hasta 5 al día)" },
  { clave: "test", texto: "Aprobar el test de un módulo" },
] as const;
export const esquemaPuntos = z.object(Object.fromEntries(MOTIVOS_PUNTOS.map((m) => [m.clave, entero(1000)])) as Record<(typeof MOTIVOS_PUNTOS)[number]["clave"], ReturnType<typeof entero>>);
export type Puntos = z.infer<typeof esquemaPuntos>;

// Directos: la zona se queda en Nueva York (no se edita); enlace de la sala https o vacío (= sin sala por defecto)
export const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;
export const esquemaDirectos = z.object({
  dias: z.array(z.number().int().min(0).max(6)).min(1, "Elige al menos un día").refine((d) => new Set(d).size === d.length, "Días repetidos")
    .transform((d) => [...d].sort((a, b) => a - b)),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "La hora va como 19:00"),
  duracion_min: z.number().int("Pon un número entero").min(15, "Como poco 15 minutos").max(300, "Como mucho 300 minutos"),
  titulo: texto(80),
  enlace_sala: z.union([z.literal(""), enlaceHttps]).transform((v) => v || null),
});
export type DirectosForm = z.input<typeof esquemaDirectos>;

export const esquemaDuracion = z.number().int("Pon un número entero").min(1, "Como poco 1 mes").max(36, "Como mucho 36 meses");

// Las secciones que guarda la acción, cada una con su clave de ajustes y su esquema
export const SECCIONES = {
  duracion: { clave: "duracion_completo_meses", esquema: esquemaDuracion },
  puntos: { clave: "puntos", esquema: esquemaPuntos },
  directos: { clave: "directos", esquema: esquemaDirectos },
  popup: { clave: "popup_subir_plan", esquema: esquemaPopup },
} as const;
export type Seccion = keyof typeof SECCIONES;

// JSON con las claves ordenadas: jsonb devuelve los objetos con otro orden y saldría «cambiado» sin serlo
export const estable = (v: unknown): string =>
  JSON.stringify(v, (_, val) => (val && typeof val === "object" && !Array.isArray(val) ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => a.localeCompare(b))) : val));

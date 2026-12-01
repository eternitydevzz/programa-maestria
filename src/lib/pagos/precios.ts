// Planes y formas de pago (plan principal §2.1). Sin dependencias: lo usan la página de planes, el checkout,
// el webhook y las pruebas. Los IDs de precio de Stripe viven en ajustes.precios (prueba y real), no aquí.

export type OpcionPago = "club_mensual" | "club_anual" | "completo_unico" | "completo_2m" | "completo_3m" | "completo_4s" | "completo_8s";

export type Opcion = {
  id: OpcionPago;
  plan: "membresia" | "completo";
  periodo: "mensual" | "anual" | "plazos" | "unico";
  nombre: string;
  centimos: number;               // lo que se cobra cada vez (cuota o pago único), en USD
  cuotas?: number;                // plazos: número fijo de cuotas
  intervalo?: "month" | "week";   // plazos y Club: cada cuánto se cobra
};

export const OPCIONES: Record<OpcionPago, Opcion> = {
  club_mensual: { id: "club_mensual", plan: "membresia", periodo: "mensual", nombre: "Club · mensual", centimos: 4_700, intervalo: "month" },
  club_anual: { id: "club_anual", plan: "membresia", periodo: "anual", nombre: "Club · anual", centimos: 47_000 },
  completo_unico: { id: "completo_unico", plan: "completo", periodo: "unico", nombre: "Programa completo · pago único", centimos: 199_700 },
  completo_2m: { id: "completo_2m", plan: "completo", periodo: "plazos", nombre: "Programa completo · 2 cuotas al mes", centimos: 102_000, cuotas: 2, intervalo: "month" },
  completo_3m: { id: "completo_3m", plan: "completo", periodo: "plazos", nombre: "Programa completo · 3 cuotas al mes", centimos: 70_000, cuotas: 3, intervalo: "month" },
  completo_4s: { id: "completo_4s", plan: "completo", periodo: "plazos", nombre: "Programa completo · 4 cuotas a la semana", centimos: 51_000, cuotas: 4, intervalo: "week" },
  completo_8s: { id: "completo_8s", plan: "completo", periodo: "plazos", nombre: "Programa completo · 8 cuotas a la semana", centimos: 26_000, cuotas: 8, intervalo: "week" },
};

export const esOpcion = (v: unknown): v is OpcionPago => typeof v === "string" && v in OPCIONES;

// Total que paga en cada forma (para mostrarlo y para las pruebas)
export const totalCentimos = (o: Opcion): number => o.centimos * (o.cuotas ?? 1);

export const dolares = (centimos: number): string =>
  `$${(centimos / 100).toLocaleString("en-US", { minimumFractionDigits: centimos % 100 ? 2 : 0, maximumFractionDigits: 2 }).replace(/,/g, ".")}`;

// Versión del texto de la casilla de renuncia al desistimiento (cambia cuando el abogado dé el texto final)
export const VERSION_TEXTO_DESISTIMIENTO = "provisional-2026-12-01";   // 1 dic: reembolsos según plan (Club ninguno; completo, su contrato)

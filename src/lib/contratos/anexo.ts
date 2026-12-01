// Anexo A simplificado (pieza 2, 27 nov; Jose: «poner lo justo»): participante, contratante, domicilio, programa, precio
// total, cuotas (si las hay), activación y fin. Todo sale de lo que ya sabemos y de los datos del paso 1. Sin dependencias.
import { OPCIONES, esOpcion, totalCentimos, type OpcionPago } from "@/lib/pagos/precios";
import type { Programa } from "./textos";
import type { FilaOnboardingCompleta } from "@/lib/onboarding/estado";

export type Cuota = { fecha: string; centimos: number };
export type Anexo = {
  participante: { nombre: string; email: string; telefono: string; mayorEdad: boolean };
  contratante: { tipo: "persona" | "empresa"; empresa: string | null; cargo: string | null };
  domicilio: string;
  programa: Programa;
  precioTotal: number;          // en céntimos de USD
  formaPago: "unico" | "plazos";
  cuotas: Cuota[];              // vacío si paga a plazos fuera de Stripe (no se inventa un calendario)
  activacion: string;           // AAAA-MM-DD
  fin: string;                  // activación + 6 meses (cláusula 2.1); "" en el Club (dura mientras pague)
  renovacion: "mes" | "año" | null;   // Club con suscripción: cada cuánto se cobra; null en el completo
};

const PRECIO: Record<Programa, number> = { grupal: 199_700, vip: 499_700, club: 0 };
const MESES_PROGRAMA = 6;

const dia = (iso: string) => iso.slice(0, 10);
const diasEnMes = (a: number, m: number) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();

// La misma fecha N meses después; si no existe (31 → febrero), el último día de ese mes
export function sumarMeses(fecha: string, meses: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const total = (m - 1) + meses;
  const anio = a + Math.floor(total / 12), mes = total % 12;
  const diaFinal = Math.min(d, diasEnMes(anio, mes));
  return `${anio}-${String(mes + 1).padStart(2, "0")}-${String(diaFinal).padStart(2, "0")}`;
}

function sumarDias(fecha: string, dias: number): string {
  const t = new Date(`${fecha}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + dias);
  return dia(t.toISOString());
}

function cuotasDe(opcion: OpcionPago, inicio: string): Cuota[] {
  const o = OPCIONES[opcion];
  const n = o.cuotas ?? 1;
  return Array.from({ length: n }, (_, i) => ({
    fecha: o.intervalo === "week" ? sumarDias(inicio, 7 * i) : sumarMeses(inicio, i),
    centimos: o.centimos,
  }));
}

export function anexoDe(e: {
  perfil: { email: string; fecha_alta: string };
  onboarding: FilaOnboardingCompleta;
  suscripcion: { opcion: string; inicio: string } | null;
}): Anexo {
  const o = e.onboarding;
  const programa: Programa = o.programa ?? "grupal";
  const activacion = dia(e.perfil.fecha_alta);
  if (programa === "club") return anexoClub(e, activacion);
  // Solo cuenta la suscripción del programa completo (el VIP se cobra fuera de la web)
  const sus = programa === "grupal" && e.suscripcion && esOpcion(e.suscripcion.opcion) && OPCIONES[e.suscripcion.opcion].plan === "completo"
    ? { opcion: e.suscripcion.opcion, inicio: dia(e.suscripcion.inicio) } : null;

  let formaPago: "unico" | "plazos", cuotas: Cuota[], precioTotal: number;
  if (sus) {
    const op = OPCIONES[sus.opcion];
    formaPago = op.periodo === "plazos" ? "plazos" : "unico";
    cuotas = cuotasDe(sus.opcion, sus.inicio);
    precioTotal = totalCentimos(op);
  } else {
    formaPago = o.forma_pago ?? "unico";
    precioTotal = PRECIO[programa];
    cuotas = formaPago === "unico" ? [{ fecha: activacion, centimos: precioTotal }] : [];
  }

  return {
    participante: { nombre: o.nombre_completo, email: e.perfil.email, telefono: o.whatsapp ?? "", mayorEdad: o.mayor_edad },
    contratante: o.compra_como === "empresa"
      ? { tipo: "empresa", empresa: o.empresa_nombre, cargo: o.empresa_cargo }
      : { tipo: "persona", empresa: null, cargo: null },
    domicilio: [o.direccion, o.ciudad, o.region, o.codigo_postal, o.pais].filter(Boolean).join(", "),
    programa, precioTotal, formaPago, cuotas, activacion,
    fin: sumarMeses(activacion, MESES_PROGRAMA),
    renovacion: null,
  };
}

// Club (5b, 1 dic): la cuota de su suscripción (47 $/mes o 470 $/año); sin suscripción, acceso dado por el equipo
function anexoClub(e: Parameters<typeof anexoDe>[0], activacion: string): Anexo {
  const o = e.onboarding;
  const op = e.suscripcion && esOpcion(e.suscripcion.opcion) && OPCIONES[e.suscripcion.opcion].plan === "membresia" ? OPCIONES[e.suscripcion.opcion] : null;
  return {
    participante: { nombre: o.nombre_completo, email: e.perfil.email, telefono: o.whatsapp ?? "", mayorEdad: o.mayor_edad },
    contratante: o.compra_como === "empresa"
      ? { tipo: "empresa", empresa: o.empresa_nombre, cargo: o.empresa_cargo }
      : { tipo: "persona", empresa: null, cargo: null },
    domicilio: [o.direccion, o.ciudad, o.region, o.codigo_postal, o.pais].filter(Boolean).join(", "),
    programa: "club", precioTotal: op?.centimos ?? PRECIO.club, formaPago: "unico", cuotas: [], activacion, fin: "",
    renovacion: op ? (op.periodo === "anual" ? "año" : "mes") : null,
  };
}

const usd = (c: number) => `USD ${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0 })}`;

// Las líneas «Plazo» y «Pago» del Anexo A, iguales en la pantalla y en el PDF
export function plazoDe(a: Anexo): string {
  return a.programa === "club" ? `Desde ${a.activacion}, mientras mantengas la suscripción (cancelas cuando quieras)` : `Del ${a.activacion} al ${a.fin}`;
}
export function pagoDe(a: Anexo): string {
  if (a.programa === "club") return a.renovacion ? `${usd(a.precioTotal)} al ${a.renovacion}, cobro automático en cada renovación` : "Sin cuota: acceso concedido por el equipo";
  const cuotas = a.cuotas.length ? a.cuotas.map((c) => `${c.fecha}: ${usd(c.centimos)}`).join(" · ") : "a plazos acordados con el equipo, fuera de la plataforma";
  return `${a.formaPago === "unico" ? "Único" : "Cuotas"} · ${cuotas}`;
}

// Los 23 emails del plan principal §5.7, para Panel → Ajustes → Emails. Los 1 y 2 van por el SMTP de Supabase con su
// plantilla del repo (supabase/templates): no se editan aquí. Los demás, sí (asunto, título, texto y botón), con su vista
// previa a partir de los datos de ejemplo. Sin dependencias de servidor: se prueba con Vitest.
import { z } from "zod";

export type FichaEmail = { tipo: number; nombre: string; obligatorio: boolean; editable: boolean; ejemplo: Record<string, unknown>; variables: string[] };

const futuro = (dias: number) => new Date(Date.UTC(2026, 11, 1) + dias * 86_400_000).toISOString();

export const EMAILS: FichaEmail[] = [
  { tipo: 1, nombre: "Crea tu contraseña", obligatorio: true, editable: false, ejemplo: {}, variables: [] },
  { tipo: 2, nombre: "Recuperar contraseña", obligatorio: true, editable: false, ejemplo: {}, variables: [] },
  { tipo: 3, nombre: "Invitación al equipo", obligatorio: true, editable: true, ejemplo: { nombre: "Laura", rol: "revisora" }, variables: ["nombre", "rol"] },
  { tipo: 4, nombre: "Tu pago falló", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 5, nombre: "Acceso pausado", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 6, nombre: "Acceso reactivado", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 7, nombre: "Bienvenida", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", plan: "membresia" }, variables: ["nombre"] },
  { tipo: 8, nombre: "Bienvenida al programa completo", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", accesoHasta: futuro(180) }, variables: ["nombre"] },
  { tipo: 9, nombre: "Módulo nuevo abierto", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", modulo: "Asistentes GPT para ventas", enlace: "/classroom/m05" }, variables: ["nombre", "modulo"] },
  { tipo: 10, nombre: "Directo en 1 hora", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", titulo: "Preguntas y respuestas", hora: "18:00", zona: "America/Mexico_City" }, variables: ["nombre", "titulo", "hora"] },
  { tipo: 11, nombre: "Entregable revisado", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", clase: "Primer paso Maestria · Clase 06 · Tu primer entregable", aprobado: false, feedback: "Concreta qué sistema le instalarías.", enlace: "/classroom/m01/06#activo" }, variables: ["nombre", "clase"] },
  { tipo: 12, nombre: "Entregable nuevo (al equipo)", obligatorio: false, editable: true, ejemplo: { nombre: "Laura", alumno: "Ana García", clase: "Primer paso Maestria · Clase 06 · Tu primer entregable", entregable: "00000000-0000-0000-0000-000000000000" }, variables: ["nombre", "alumno", "clase"] },
  { tipo: 13, nombre: "Te echamos de menos", obligatorio: false, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 14, nombre: "Tu programa termina pronto", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", dias: 15, accesoHasta: futuro(15), agenda: "https://api.leadconnectorhq.com/widget/booking/X7qpsbS2ChORZkwO4O3f" }, variables: ["nombre", "dias"] },
  { tipo: 15, nombre: "Tu programa terminó", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 16, nombre: "Tus Sistemas", obligatorio: true, editable: false, ejemplo: {}, variables: [] },
  { tipo: 17, nombre: "Cancelaste tu suscripción", obligatorio: true, editable: true, ejemplo: { nombre: "Ana", accesoHasta: futuro(20) }, variables: ["nombre"] },
  { tipo: 18, nombre: "Tu acceso gratis termina pronto", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", accesoHasta: futuro(7) }, variables: ["nombre"] },
  { tipo: 19, nombre: "Tu código de verificación", obligatorio: true, editable: true, ejemplo: { nombre: "Ana", codigo: "482915" }, variables: ["nombre", "codigo"] },
  { tipo: 20, nombre: "Tu solicitud no fue aprobada", obligatorio: true, editable: true, ejemplo: { nombre: "Ana", motivo: null }, variables: ["nombre"] },
  { tipo: 21, nombre: "Nueva solicitud de acceso (al admin)", obligatorio: false, editable: true, ejemplo: { nombre: "Ana García", email: "ana@ejemplo.com" }, variables: ["nombre", "email"] },
  { tipo: 22, nombre: "¡Subiste de nivel!", obligatorio: false, editable: true, ejemplo: { nombre: "Ana", nivel: "Maga", codigo: "A1B2C3D4E5" }, variables: ["nombre", "nivel", "codigo"] },
  { tipo: 23, nombre: "Tu acceso gratis terminó", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 24, nombre: "Ya tienes cuenta (pidió acceso otra vez)", obligatorio: true, editable: true, ejemplo: { nombre: "Ana" }, variables: ["nombre"] },
  { tipo: 25, nombre: "Tu contrato firmado", obligatorio: true, editable: true, ejemplo: { nombre: "Ana", programa: "Grupal" }, variables: ["nombre", "programa"] },
];
// 16 llega en la Fase C (con GitHub): hasta entonces no tiene plantilla que editar

const campo = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
export const esquemaTextos = z.object({ asunto: campo(160), titulo: campo(160), texto: campo(3000), boton: campo(40) });
export const esquemaTipoEditable = z.number().int().refine((t) => EMAILS.some((e) => e.tipo === t && e.editable), "Ese email no se edita aquí.");

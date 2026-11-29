// Popup «¡Nuevo módulo desbloqueado!» (Fase 5, 27 nov): lógica pura. Cuándo toca enseñarlo y cómo se lee lo que
// devuelve mis_modulos_nuevos() (migración 202611271700). Si la base devuelve algo raro, no hay popup: nunca rompe la página.
import { z } from "zod";

const esquemaModulosNuevos = z.array(
  z.object({ id: z.uuid(), titulo: z.string().min(1), slug: z.string().min(1), portada: z.string().nullable() }),
);
export type ModuloNuevo = z.infer<typeof esquemaModulosNuevos>[number];

export function modulosNuevosDe(datos: unknown): ModuloNuevo[] {
  const r = esquemaModulosNuevos.safeParse(datos);
  return r.success ? r.data : [];
}

// Solo alumnos con acceso, y nunca encima de la bienvenida ni de la celebración de nivel (ya pasó con el test, cbdeb40)
export function tocaCelebrarModulos(e: { esAlumno: boolean; conAcceso: boolean; bienvenidaVista: boolean; nivelPendiente: boolean }): boolean {
  return e.esAlumno && e.conAcceso && e.bienvenidaVista && !e.nivelPendiente;
}

// Popup de solicitudes para el admin (mejora 7, 1 dic; maqueta B «una a una», elegida por Cristian). Sin dependencias:
// se prueba con Vitest. Aceptar y Rechazar usan las mismas acciones que Panel → Solicitudes (mismo resultado).

export type Rol = "alumno" | "editor" | "revisor" | "admin";

// Q3 (Cristian, 1 dic: «haz lo recomendado»): sale al entrar; con «Más tarde» no vuelve hasta la siguiente sesión
export const CLAVE_MAS_TARDE = "cm-solicitudes-mas-tarde";

export const vePopupSolicitudes = (rol: Rol | null, pendientes: number): boolean => rol === "admin" && pendientes > 0;

// D3: sin plan elegido no se acepta. La fecha vacía vale lo mismo que en el panel (Club mientras pague; completo, 6 meses)
export function formAceptar(id: string, plan: string, hasta: string): FormData | null {
  if (plan !== "membresia" && plan !== "completo") return null;
  const f = new FormData();
  f.append("ids", id);
  f.set("plan", plan);
  f.set("acceso_hasta", hasta);
  return f;
}

export function haceHoras(iso: string, ahora = Date.now()): string {
  const h = Math.floor((ahora - new Date(iso).getTime()) / 3_600_000);
  if (h < 1) return "Hace un momento";
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "Ayer" : `Hace ${d} días`;
}

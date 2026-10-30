// Rutas públicas y destino seguro tras entrar (sin dependencias: lo usan proxy.ts, las acciones y las pruebas).

// Páginas y APIs que no piden sesión (plan técnico §5). Los webhooks y crons llevan su propia firma.
const PUBLICAS_EXACTAS = ["/login", "/solicitar-acceso", "/recuperar", "/planes", "/pago-hecho", "/terminos", "/privacidad", "/api/pago/checkout"]; // el checkout lo usa también quien aún no tiene cuenta
const PUBLICAS_PREFIJO = ["/auth/", "/crear-clave", "/pagar/", "/certificado/", "/api/webhooks/", "/api/cron/"];

export function esPublica(ruta: string): boolean {
  return PUBLICAS_EXACTAS.includes(ruta) || PUBLICAS_PREFIJO.some((p) => ruta === p.replace(/\/$/, "") || ruta.startsWith(p));
}

// Solo rutas internas como destino tras el login (evita redirigir a otra web)
export function destinoSeguro(desde: unknown): string {
  return typeof desde === "string" && desde.startsWith("/") && !desde.startsWith("//") && !desde.startsWith("/\\") ? desde : "/inicio";
}

export const ROLES_EQUIPO = ["editor", "revisor", "admin"] as const;

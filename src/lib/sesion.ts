// Login con cuentas definidas en variables de entorno y sesión en una cookie firmada (HMAC).
// USUARIOS="email:contraseña;email2:contraseña2"  ·  SESION_SECRETO=texto largo y aleatorio
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_SESION = "cm-sesion";
export const DURACION_SESION_S = 60 * 60 * 24 * 30; // 30 días

type Cuenta = { email: string; clave: string };

function leerCuentas(): Cuenta[] {
  return (process.env.USUARIOS ?? "")
    .split(";")
    .map((entrada) => {
      const separador = entrada.indexOf(":");
      return { email: entrada.slice(0, separador).trim().toLowerCase(), clave: entrada.slice(separador + 1).trim() };
    })
    .filter((c) => c.email && c.clave);
}

const secreto = (): string | null => {
  const s = process.env.SESION_SECRETO ?? "";
  return s.length >= 32 ? s : null;
};

export const loginConfigurado = (): boolean => secreto() !== null && leerCuentas().length > 0;

// Compara sin filtrar por tiempo cuántos caracteres coinciden
function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function comprobarCredenciales(email: string, clave: string): boolean {
  const cuenta = leerCuentas().find((c) => c.email === email.trim().toLowerCase());
  // Se compara también cuando el email no existe, para no revelar qué cuentas hay
  return iguales(cuenta?.clave ?? "\u0000sin-cuenta", clave) && cuenta !== undefined;
}

const firmar = (datos: string, clave: string) => createHmac("sha256", clave).update(datos).digest("base64url");

export function crearToken(email: string): string {
  const clave = secreto();
  if (!clave) throw new Error("Falta SESION_SECRETO (mínimo 32 caracteres)");
  const datos = Buffer.from(JSON.stringify({ e: email.trim().toLowerCase(), x: Date.now() + DURACION_SESION_S * 1000 })).toString("base64url");
  return `${datos}.${firmar(datos, clave)}`;
}

// Devuelve el email si el token es auténtico, no ha caducado y la cuenta sigue existiendo
export function verificarToken(token: string | undefined): string | null {
  const clave = secreto();
  if (!clave || !token) return null;
  const [datos, firma] = token.split(".");
  if (!datos || !firma || !iguales(firma, firmar(datos, clave))) return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(datos, "base64url").toString()) as { e: string; x: number };
    if (typeof x !== "number" || x < Date.now()) return null;
    return leerCuentas().some((c) => c.email === e) ? e : null;
  } catch {
    return null;
  }
}

// Solo rutas internas como destino tras el login (evita redirigir a otra web)
export function destinoSeguro(desde: unknown): string {
  return typeof desde === "string" && desde.startsWith("/") && !desde.startsWith("//") && !desde.startsWith("/\\") ? desde : "/inicio";
}

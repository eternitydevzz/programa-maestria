// Entrar: comprueba email y contraseña y deja la cookie de sesión.
import { NextResponse } from "next/server";
import { COOKIE_SESION, DURACION_SESION_S, comprobarCredenciales, crearToken, destinoSeguro, loginConfigurado } from "@/lib/sesion";

const MAX_LARGO = 200;
const ESPERA_FALLO_MS = 700; // frena los intentos de adivinar contraseñas

export async function POST(req: Request): Promise<Response> {
  if (!loginConfigurado()) {
    return NextResponse.json({ error: "El acceso no está configurado: faltan USUARIOS o SESION_SECRETO en Vercel." }, { status: 503 });
  }
  const cuerpo = (await req.json().catch(() => null)) as { email?: unknown; clave?: unknown; desde?: unknown } | null;
  const email = typeof cuerpo?.email === "string" ? cuerpo.email : "";
  const clave = typeof cuerpo?.clave === "string" ? cuerpo.clave : "";
  if (!email || !clave || email.length > MAX_LARGO || clave.length > MAX_LARGO) {
    return NextResponse.json({ error: "Escribe tu email y tu contraseña." }, { status: 400 });
  }

  if (!comprobarCredenciales(email, clave)) {
    await new Promise((r) => setTimeout(r, ESPERA_FALLO_MS));
    return NextResponse.json({ error: "Email o contraseña incorrectos." }, { status: 401 });
  }

  const res = NextResponse.json({ destino: destinoSeguro(cuerpo?.desde) });
  res.cookies.set(COOKIE_SESION, crearToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_S,
  });
  return res;
}

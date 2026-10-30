// Enlace de los emails 1 (crear contraseña) y 2 (recuperar): verifica el token_hash, deja la sesión en cookies
// HttpOnly y lleva a /crear-clave. inviteUserByEmail no admite PKCE (comprobado en auth-js), por eso se usa token_hash.
import { NextResponse, type NextRequest } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

const TIPOS = new Set(["invite", "recovery"]);

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type");
  if (tokenHash && tipo && TIPOS.has(tipo)) {
    const supabase = await clienteServidor();
    const { error } = await supabase.auth.verifyOtp({ type: tipo as "invite" | "recovery", token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL("/crear-clave", request.url));
  }
  return NextResponse.redirect(new URL("/recuperar?enlace=caducado", request.url));
}

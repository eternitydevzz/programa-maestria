// Enlace de los emails 1 (crear contraseña), 2 (recuperar) y cambiar email: verifica el token_hash, deja la sesión en
// cookies HttpOnly y lleva a /crear-clave (o al perfil, si cambió el email). inviteUserByEmail no admite PKCE (comprobado en auth-js), por eso se usa token_hash.
import { after, NextResponse, type NextRequest } from "next/server";
import { emailAStripe } from "@/lib/stripe/cliente";
import { clienteServidor } from "@/lib/supabase/servidor";

// Adónde va cada enlace: crear la contraseña (1 y 2) o el perfil con el email ya cambiado (cambiar email, 1 nov)
const DESTINO: Record<string, string> = { invite: "/crear-clave", recovery: "/crear-clave", email_change: "/perfil?email=cambiado#email" };

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type");
  if (tokenHash && tipo && Object.hasOwn(DESTINO, tipo)) {
    const supabase = await clienteServidor();
    const { data, error } = await supabase.auth.verifyOtp({ type: tipo as "invite" | "recovery" | "email_change", token_hash: tokenHash });
    if (!error) {
      // Email nuevo: también al cliente de Stripe, después de redirigir (Cristian, 3 nov)
      const usuario = data.user;
      if (tipo === "email_change" && usuario?.email) after(() => emailAStripe(usuario.id, usuario.email!).then(() => undefined));
      return NextResponse.redirect(new URL(DESTINO[tipo], request.url));
    }
  }
  const caducado = tipo === "email_change" ? "/perfil?email=caducado#email" : "/recuperar?enlace=caducado";
  return NextResponse.redirect(new URL(caducado, request.url));
}

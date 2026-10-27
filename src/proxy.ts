// Puerta de la plataforma: sin sesión válida, las páginas llevan a /login y la API responde 401.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarToken } from "@/lib/sesion";

const PUBLICAS = ["/login", "/api/login"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const email = verificarToken(request.cookies.get(COOKIE_SESION)?.value);
  const publica = PUBLICAS.includes(pathname);

  if (email && pathname === "/login") return NextResponse.redirect(new URL("/inicio", request.url));
  if (email || publica) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("desde", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  // Todo menos los archivos estáticos (JS/CSS de Next, portadas, logo e iconos)
  matcher: ["/((?!_next/static|_next/image|portadas/|marca/|icon\\.png|favicon\\.ico).*)"],
};

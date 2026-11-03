// Puerta de la plataforma (corre en Node.js en Next 16): refresca la sesión de Supabase en cada petición y
// decide rutas. Es una comprobación rápida: los permisos de verdad los deciden dal.ts (primera puerta) y RLS (segunda).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { entorno } from "@/lib/entorno";
import { opcionesCookie } from "@/lib/supabase/cookies";
import { ROLES_EQUIPO, esPublica } from "@/lib/rutas";
import { clienteAdmin } from "@/lib/supabase/admin";

export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = entorno();

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: opcionesCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, { ...options, ...opcionesCookie }));
      },
    },
  });

  // getClaims() verifica el JWT (y lo refresca si hace falta): no se fía de la cookie sin comprobarla
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as { sub?: string; user_role?: string } | undefined;
  const conSesion = Boolean(claims?.sub);
  const { pathname, search } = request.nextUrl;

  // El panel no existe para quien no es del equipo: 404, no 403, para no confirmar que existe
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    if (!conSesion || !ROLES_EQUIPO.includes(claims?.user_role as (typeof ROLES_EQUIPO)[number])) {
      // Registro de seguridad (§16, Panel → Equipo): quién (si hay sesión) y qué ruta; sin más datos personales.
      // Como mucho 30 por hora y por IP (L3.4): quien pruebe rutas en bucle no llena la auditoría (sigue viendo el 404)
      const admin = clienteAdmin();
      const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "desconocida";
      const { data: apuntar } = await admin.rpc("contar_intento", { p_clave: `aud_denegado:${ip}`, p_ventana_seg: 3600, p_maximo: 30 });
      if (apuntar !== false)
        await admin.from("auditoria").insert({ accion: "acceso_denegado", objeto: pathname.slice(0, 200), quien: claims?.sub ?? null }).then(() => undefined, () => undefined);
      return new NextResponse("No encontrado", { status: 404 });
    }
    return respuesta;
  }

  if (conSesion && (pathname === "/login" || pathname === "/solicitar-acceso")) {
    return NextResponse.redirect(new URL("/inicio", request.url));
  }
  if (conSesion || esPublica(pathname)) return respuesta;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: { codigo: "sin_sesion", mensaje: "Inicia sesión para continuar." } }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("desde", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  // Todo menos los archivos estáticos (JS/CSS de Next, portadas, marca e iconos) y /monitoring (avisos a Sentry)
  matcher: ["/((?!_next/static|_next/image|portadas/|marca/|logos/|icon\\.png|favicon\\.ico|monitoring).*)"],
};

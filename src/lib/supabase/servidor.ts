// Cliente de Supabase con la sesión del usuario (RLS activa). Para Server Components, Server Actions y Route Handlers.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { entorno } from "@/lib/entorno";
import { opcionesCookie } from "./cookies";

export async function clienteServidor() {
  const almacen = await cookies();
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = entorno();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: opcionesCookie,
    ...(process.env.MEDIR_TIEMPOS === "1" ? { global: { fetch: fetchMedido } } : {}),
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => almacen.set(name, value, { ...options, ...opcionesCookie }));
        } catch {
          // En un Server Component no se pueden escribir cookies: proxy.ts ya refresca la sesión en cada petición
        }
      },
    },
  });
}

// Medición temporal de la velocidad (1 nov): con MEDIR_TIEMPOS=1 cada consulta deja en el log de Vercel cuándo empezó
// y cuánto tardó (sin datos: solo la tabla o función y los nombres de los filtros)
async function fetchMedido(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const ini = Date.now();
  const r = await fetch(entrada, init);
  const u = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  console.log(JSON.stringify({ medir: u.pathname.replace(/^\/(rest|auth)\/v1\//, ""), filtros: [...u.searchParams.keys()].join(","), ini, ms: Date.now() - ini }));
  return r;
}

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

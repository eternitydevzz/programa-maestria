// Cliente con la clave secreta (se salta RLS). SOLO en el servidor y solo para: webhooks, crons, aprobar
// solicitudes y altas, certificados, GitHub, CSV, Storage del panel y el catálogo común con caché (datos/comun.ts, que
// filtra por plan fuera de la caché). Quien lo use para un usuario debe llamar antes a exigirRol() (plan técnico §9).
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { entorno } from "@/lib/entorno";

export function clienteAdmin() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = entorno();
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// La única puerta de datos de la sesión (plan técnico §4–§5). Cada página y cada acción pasa por aquí;
// RLS es la segunda puerta. Lee el perfil de la tabla en cada petición: un corte de acceso vale al momento.
import "server-only";
import * as Sentry from "@sentry/nextjs";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { after, connection } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";
import { clienteAdmin } from "@/lib/supabase/admin";

export type Rol = "alumno" | "editor" | "revisor" | "admin";
export type Plan = "membresia" | "completo";
export type EstadoAcceso = "activo" | "aviso_impago" | "cancela_al_final" | "pausado" | "baja";

export type Perfil = {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  plan: Plan | null;
  estado: EstadoAcceso;
  fecha_alta: string;
  acceso_hasta: string | null;
  zona_horaria: string;
  tratamiento: "masculino" | "femenino" | null;
  foto_url: string | null;
  ultimo_acceso: string | null;
  email_rebota: boolean;   // no se le envían emails (rebotó o lo desactivó el admin): franja «Tu email no es válido»
  es_prueba: boolean;      // cuenta de prueba (se borran al lanzar; solo ellas pueden usar ?probar-error=1)
};

const COLUMNAS = "id, nombre, email, rol, plan, estado, fecha_alta, acceso_hasta, zona_horaria, tratamiento, foto_url, ultimo_acceso, email_rebota, es_prueba";

// Una vez por petición (cache de React): el layout y la página no consultan dos veces
export const usuarioActual = cache(async (): Promise<Perfil | null> => {
  await connection(); // la sesión es de cada petición: nada de esto se prerenderiza (Cache Components)
  const supabase = await clienteServidor();
  // getClaims() verifica la firma del JWT en local (claves ES256 del proyecto, JWKS en caché): ahorra la llamada de red
  // de getUser() en cada página (1 nov, velocidad del menú). Si la cuenta se borra o se pausa lo dice la fila de perfiles.
  const { data: auth } = await supabase.auth.getClaims();
  const id = auth?.claims?.sub;
  if (!id) return null;
  Sentry.setUser({ id }); // Sentry cuenta a cuántos alumnos les falla algo (solo el id, sin email)
  const { data } = await supabase.from("perfiles").select(COLUMNAS).eq("id", id).maybeSingle();
  return (data as Perfil | null) ?? null;
});

// ¿Puede ver contenido ahora? (la misma regla que tiene_acceso() en la base de datos)
export function tieneAcceso(p: Perfil): boolean {
  if (p.rol !== "alumno") return true;
  const estadoOk = p.estado === "activo" || p.estado === "aviso_impago" || p.estado === "cancela_al_final";
  return estadoOk && (!p.acceso_hasta || new Date(p.acceso_hasta) > new Date());
}

// Pausado (impago, fin del programa o a mano): entra y ve «Tu acceso está pausado», pero sus acciones no cambian nada
// (L3.9). La base de datos también lo frena en proteger_perfil (migración 1301).
export const estaPausado = (p: Perfil): boolean => p.rol === "alumno" && p.estado === "pausado";
export const MENSAJE_PAUSADO = "Tu acceso está en pausa: no se puede cambiar nada hasta que vuelva.";

// Club (membresía): lo «solo programa completo» se le cierra también en el servidor, no solo en el menú.
// Quien viene del completo y paga el Club (via_club) conserva plan «completo», así que no entra aquí.
export const esClub = (p: Perfil): boolean => p.rol === "alumno" && p.plan === "membresia";

// Páginas de la plataforma: sin sesión → login. Sin perfil (cuenta sin alta) → login con aviso.
export async function exigirSesion(desde?: string): Promise<Perfil> {
  const yo = await usuarioActual();
  if (!yo) redirect(desde ? `/login?desde=${encodeURIComponent(desde)}` : "/login");
  // Último acceso (Fase 5: email 13, activos 7/30 días): como mucho una vez por hora, después de responder
  if (!yo.ultimo_acceso || Date.now() - new Date(yo.ultimo_acceso).getTime() > 3_600_000) {
    // Con la clave del servidor: dentro de after() no se pueden leer las cookies de la sesión (el usuario ya está comprobado arriba)
    after(async () => {
      const { error } = await clienteAdmin().from("perfiles").update({ ultimo_acceso: new Date().toISOString() }).eq("id", yo.id);
      if (error) console.error("No se pudo guardar el último acceso", error.message);
    });
  }
  return yo;
}

// Panel y acciones del equipo: si no tiene el rol, 404 (no confirma que exista)
export async function exigirRol(...roles: Rol[]): Promise<Perfil> {
  const yo = await usuarioActual();
  if (!yo || !roles.includes(yo.rol)) notFound();
  return yo;
}

// Para Server Actions: devuelve el perfil o null, sin redirigir (la acción responde con su error)
export async function perfilParaAccion(...roles: Rol[]): Promise<Perfil | null> {
  const yo = await usuarioActual();
  if (!yo) return null;
  if (roles.length && !roles.includes(yo.rol)) return null;
  return yo;
}

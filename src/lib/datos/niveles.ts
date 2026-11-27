// Niveles y certificados del alumno (Fase 8), con la sesión: RLS y las funciones de 1001/1002 deciden qué ve.
import "server-only";
import { cache } from "react";
import type { Perfil } from "@/lib/dal";
import type { MiNivel, ReglasPuntos } from "@/lib/ranking";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { masAlto, type CertificadoAlumno, type FilaNivel } from "@/lib/niveles/niveles";
import { clienteServidor } from "@/lib/supabase/servidor";

export type MisNiveles = { tabla: FilaNivel[]; nivel: MiNivel | null; certificados: CertificadoAlumno[] };

// Una vez por petición (Inicio pinta el saludo y «Tu nivel»)
export const leerMisNiveles = cache(async (yo: Perfil): Promise<MisNiveles> => {
  const supabase = await clienteServidor();
  const [tabla, nivel, certs] = await Promise.all([
    supabase.rpc("tabla_niveles"),
    supabase.rpc("mi_nivel"),
    supabase.from("certificados").select("nivel, codigo, fecha, celebrado").eq("alumno_id", yo.id),
  ]);
  if (tabla.error || certs.error) throw new Error(`No se pudieron leer los niveles: ${(tabla.error ?? certs.error)?.message}`);
  return { tabla: (tabla.data ?? []) as FilaNivel[], nivel: (nivel.data as MiNivel | null) ?? null, certificados: (certs.data ?? []) as CertificadoAlumno[] };
});

// La bienvenida: ¿ya la vio? y cómo se ganan los puntos (ajustes.puntos, por función)
export const leerBienvenida = cache(async (yo: Perfil): Promise<{ vista: boolean; tabla: FilaNivel[]; reglas: ReglasPuntos }> => {
  const supabase = await clienteServidor();
  const [p, tabla, reglas] = await Promise.all([
    supabase.from("perfiles").select("tour_visto").eq("id", yo.id).maybeSingle(),
    supabase.rpc("tabla_niveles"),
    supabase.rpc("reglas_puntos"),
  ]);
  return { vista: p.data?.tour_visto ?? true, tabla: (tabla.data ?? []) as FilaNivel[], reglas: (reglas.data as ReglasPuntos | null) ?? {} };
});

// Al cargar la plataforma: revisa su nivel (requisito de días del Club sin esperar al cron; D3) y devuelve el nivel
// más alto que aún no ha celebrado, con su código para descargar el certificado.
// Una vez por petición: la leen la celebración de nivel y el popup de módulo nuevo (que espera a que no haya ninguna)
export const leerCelebracion = cache(async (yo: Perfil): Promise<{ nivel: ClaveNivel; codigo: string } | null> => {
  if (yo.rol !== "alumno") return null;
  const supabase = await clienteServidor();
  const r = await supabase.rpc("revisar_mi_nivel");
  if (r.error) console.error("No se pudo revisar el nivel", r.error.message);
  const { data } = await supabase.from("certificados").select("nivel, codigo").eq("alumno_id", yo.id).eq("celebrado", false);
  const lista = (data ?? []) as Pick<CertificadoAlumno, "nivel" | "codigo">[];
  const alto = masAlto(lista);
  const c = lista.find((x) => x.nivel === alto);
  return c ? { nivel: c.nivel, codigo: c.codigo } : null;
});

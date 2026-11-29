// Popup «¡Nuevo módulo desbloqueado!» (Fase 5, 27 nov): en cada página revisa si se le abrió algún módulo desde la
// última vez (mis_modulos_nuevos, migración 202611271700). Va detrás de la bienvenida y de la celebración de nivel:
// si alguna de las dos está pendiente, no sale (y no gasta la siembra). Lo coloca (plataforma)/layout.tsx.
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { leerBienvenida, leerCelebracion } from "@/lib/datos/niveles";
import { modulosNuevosDe, tocaCelebrarModulos } from "@/lib/modulos/celebracion";
import { clienteServidor } from "@/lib/supabase/servidor";
import { ModuloDesbloqueadoModal } from "./ModuloDesbloqueadoModal";

export async function ModuloDesbloqueado() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  const [bienvenida, nivel] = await Promise.all([leerBienvenida(yo), leerCelebracion(yo)]);
  const toca = tocaCelebrarModulos({ esAlumno: true, conAcceso: true, bienvenidaVista: bienvenida.vista, nivelPendiente: nivel !== null });
  if (!toca) return null;
  const supabase = await clienteServidor();
  const { data, error } = await supabase.rpc("mis_modulos_nuevos");
  if (error) {
    console.error("No se pudieron leer los módulos nuevos", error.message);
    return null;
  }
  const modulos = modulosNuevosDe(data);
  return modulos.length ? <ModuloDesbloqueadoModal modulos={modulos} /> : null;
}

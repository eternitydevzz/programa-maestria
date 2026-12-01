// Popup de los admins (contrato C3; mejora 7, 1 dic): si hay solicitudes de acceso sin aprobar, sale al entrar con la
// primera (maqueta B «una a una», elegida por Cristian). Solo el admin (un alumno, editor o revisor nunca lo ve). Mismas
// solicitudes que Panel → Solicitudes: pendientes y del mismo «mundo» (el admin real no ve las de prueba). Los admins no
// tienen bienvenida, celebración ni módulo nuevo, así que no se pisa con otro popup.
import { usuarioActual } from "@/lib/dal";
import { vePopupSolicitudes } from "@/lib/avisos/solicitudes";
import { miMundo } from "@/lib/datos/mundo";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";
import { AvisosAdminModal, type SolicitudPopup } from "./AvisosAdminModal";

export async function AvisosAdmin(): Promise<React.ReactNode> {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "admin") return null;
  const mundo = await miMundo(await clienteServidor());
  // solicitudes no tiene RLS de lectura (solo el servidor): con la clave secreta, y aquí solo llega un admin
  const { data, error } = await clienteAdmin()
    .from("solicitudes")
    .select("id, nombre, email, whatsapp, creado_en, email_verificado_en")
    .eq("estado", "pendiente")
    .eq("es_prueba", mundo)
    .order("creado_en", { ascending: true });   // las más viejas primero, como el panel
  if (error) {
    console.error("No se pudieron leer las solicitudes para el popup", error.message);
    return null;
  }
  const filas = (data ?? []) as SolicitudPopup[];
  return vePopupSolicitudes(yo.rol, filas.length) ? <AvisosAdminModal solicitudes={filas} /> : null;
}

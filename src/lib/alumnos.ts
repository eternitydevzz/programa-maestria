// Alta de un alumno (las 3 vías: Stripe, solicitud aprobada, alta a mano). Usa la clave secreta: quien la llame
// tiene que haber comprobado antes el permiso (exigirRol) o la firma (webhook de Stripe).
import "server-only";
import { entorno } from "@/lib/entorno";
import { clienteAdmin } from "@/lib/supabase/admin";
import * as v from "@/lib/validacion";
import { fallo, type Resultado } from "@/lib/validacion";

// Crea el usuario de Auth (con o sin el email 1) y su perfil
export async function crearAlumno(d: {
  nombre: string; email: string; whatsapp: string | null; plan: "membresia" | "completo"; origen: "solicitud" | "manual" | "stripe" | "gratis";
  fechaAlta: Date; accesoHasta: string | null; enviarEmail: boolean; extra?: Record<string, unknown>;
  prueba?: boolean; // un pago de Stripe en modo prueba: cuenta de prueba aunque el email sea real (hallazgo de José, 31 oct)
}): Promise<Resultado<{ id: string }>> {
  const admin = clienteAdmin();
  const prueba = Boolean(d.prueba) || v.esCorreoDePrueba(d.email);
  const { SITE_URL } = entorno();
  const creado = d.enviarEmail
    ? await admin.auth.admin.inviteUserByEmail(d.email, { data: { nombre: d.nombre }, redirectTo: `${SITE_URL}/crear-clave` })
    : await admin.auth.admin.createUser({ email: d.email, email_confirm: true, user_metadata: { nombre: d.nombre } });
  if (creado.error || !creado.data.user) {
    const ya = /already|registered|exists/i.test(creado.error?.message ?? "");
    return fallo(ya ? "ya_existe" : "error", ya ? `Ya hay una cuenta con ${d.email}.` : `No se pudo crear la cuenta de ${d.email} (${creado.error?.message ?? "sin usuario"}).`); // solo lo ven el equipo y eventos_stripe
  }
  const id = creado.data.user.id;
  const { error } = await admin.from("perfiles").insert({
    id, nombre: d.nombre, email: d.email, whatsapp: d.whatsapp, rol: "alumno", plan: d.plan, origen: d.origen,
    fecha_alta: d.fechaAlta.toISOString(), acceso_hasta: d.accesoHasta, es_prueba: prueba, ...d.extra,
  });
  if (error) {
    await admin.auth.admin.deleteUser(id); // sin perfil la cuenta no sirve: se deshace
    return fallo("error", `No se pudo crear el perfil de ${d.email}.`);
  }
  if (!prueba) {
    await admin.from("eventos_ghl").insert({ tipo: "alta", datos: { email: d.email, nombre: d.nombre, whatsapp: d.whatsapp, plan: d.plan, origen: d.origen } });
  }
  return { ok: true, datos: { id } };
}

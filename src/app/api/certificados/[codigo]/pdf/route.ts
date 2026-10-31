// Descargar un certificado (técnico §8.11): RLS solo devuelve la fila al dueño (o al admin y al revisor). La primera
// vez se genera el PDF, se guarda en el bucket privado «certificados» y se apunta su ruta; después, solo se firma.
// Responde con una URL firmada de 60 s.
import { usuarioActual } from "@/lib/dal";
import { entorno } from "@/lib/entorno";
import { crearPdfCertificado } from "@/lib/niveles/certificado-pdf";
import type { ClaveNivel } from "@/lib/niveles/insignias";
import { codigoValido } from "@/lib/niveles/niveles";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const maxDuration = 30;

export async function GET(_: Request, ctx: RouteContext<"/api/certificados/[codigo]/pdf">): Promise<Response> {
  const codigo = codigoValido((await ctx.params).codigo);
  if (!codigo) return new Response("No encontrado", { status: 404 });
  if (!(await usuarioActual())) return new Response("Inicia sesión", { status: 401 });
  const supabase = await clienteServidor();
  const { data: c } = await supabase.from("certificados").select("id, alumno_id, nivel, ruta_pdf").eq("codigo", codigo).maybeSingle();
  if (!c) return new Response("No encontrado", { status: 404 });

  const admin = clienteAdmin();
  const { data: v } = await supabase.rpc("verificar_certificado", { p_codigo: codigo }).maybeSingle<{ nombre: string; nivel_nombre: string; fecha: string }>();
  if (!v) return new Response("No encontrado", { status: 404 });
  let ruta = c.ruta_pdf as string | null;
  if (!ruta) {
    try {
      const pdf = await crearPdfCertificado({ nombre: v.nombre, nivel: c.nivel as ClaveNivel, nivelNombre: v.nivel_nombre, fecha: `${v.fecha}T12:00:00Z`, codigo, sitio: entorno().SITE_URL });
      ruta = `${c.alumno_id}/${c.nivel}.pdf`;
      const { error: e1 } = await admin.storage.from("certificados").upload(ruta, pdf, { contentType: "application/pdf", upsert: true });
      if (e1) throw new Error(e1.message);
      const { error: e2 } = await admin.from("certificados").update({ ruta_pdf: ruta }).eq("id", c.id);
      if (e2) throw new Error(e2.message);
    } catch (e) {
      console.error("No se pudo crear el certificado", codigo, e instanceof Error ? e.message : e);
      return new Response("No hemos podido preparar tu certificado. Inténtalo de nuevo en un momento.", { status: 500 });
    }
  }
  const nombreArchivo = `Certificado de ${v.nivel_nombre} - Codigo Maestria.pdf`;
  const { data, error } = await admin.storage.from("certificados").createSignedUrl(ruta, 60, { download: nombreArchivo });
  if (error || !data) return new Response("No se pudo preparar la descarga", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}

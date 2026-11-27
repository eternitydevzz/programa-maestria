// Descargar un contrato firmado (pieza 2, 27 nov). RLS solo devuelve la fila al dueño (o al equipo). La primera vez se
// genera el PDF, se guarda en el bucket privado «contratos» y se apunta su ruta; después, solo se firma la URL (60 s).
import { z } from "zod";
import type { Anexo } from "@/lib/contratos/anexo";
import { crearPdfContrato } from "@/lib/contratos/pdf";
import { textoContrato, VERSION_CONTRATO, type Programa } from "@/lib/contratos/textos";
import { usuarioActual } from "@/lib/dal";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export const maxDuration = 30;

type Fila = { id: string; alumno_id: string; programa: Programa; version: string; texto_sha256: string; anexo: Anexo; nombre_firma: string; ip: string; firmado_en: string; ruta_pdf: string | null };

export async function GET(_: Request, ctx: RouteContext<"/api/contratos/[id]/pdf">): Promise<Response> {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("No encontrado", { status: 404 });
  if (!(await usuarioActual())) return new Response("Inicia sesión", { status: 401 });
  const { data } = await (await clienteServidor()).from("contratos")
    .select("id, alumno_id, programa, version, texto_sha256, anexo, nombre_firma, ip, firmado_en, ruta_pdf").eq("id", id).maybeSingle();
  const c = data as Fila | null;
  if (!c) return new Response("No encontrado", { status: 404 });

  const admin = clienteAdmin();
  let ruta = c.ruta_pdf;
  if (!ruta) {
    // Solo se puede volver a componer el texto de la versión actual (las viejas ya tendrán su PDF guardado)
    if (c.version !== VERSION_CONTRATO) return new Response("Este contrato no está disponible. Escríbenos a info@codigomaestria.com.", { status: 404 });
    try {
      const pdf = await crearPdfContrato({ texto: textoContrato(c.programa), anexo: c.anexo,
        firma: { nombreFirma: c.nombre_firma, firmadoEn: c.firmado_en, ip: c.ip, sha256: c.texto_sha256 } });
      ruta = `${c.alumno_id}/${c.id}.pdf`;
      const { error: e1 } = await admin.storage.from("contratos").upload(ruta, pdf, { contentType: "application/pdf", upsert: true });
      if (e1) throw new Error(e1.message);
      const { error: e2 } = await admin.from("contratos").update({ ruta_pdf: ruta }).eq("id", c.id);
      if (e2) throw new Error(e2.message);
    } catch (e) {
      console.error("No se pudo crear el contrato en PDF", c.id, e instanceof Error ? e.message : e);
      return new Response("No hemos podido preparar tu contrato. Inténtalo de nuevo en un momento.", { status: 500 });
    }
  }
  const nombreArchivo = `Contrato Codigo Maestria ${c.programa === "vip" ? "VIP" : "Grupal"}.pdf`;
  const { data: url, error } = await admin.storage.from("contratos").createSignedUrl(ruta, 60, { download: nombreArchivo });
  if (error || !url) return new Response("No se pudo preparar la descarga", { status: 500 });
  return Response.redirect(url.signedUrl, 302);
}

// El contrato que le toca, sin firmar, para leerlo o guardarlo antes de firmar (cláusula 8.3). Con sus datos del paso 1.
import { crearPdfContrato } from "@/lib/contratos/pdf";
import { usuarioActual } from "@/lib/dal";
import { leerOnboarding } from "@/lib/datos/onboarding";

export const maxDuration = 30;

export async function GET(): Promise<Response> {
  const yo = await usuarioActual();
  if (!yo) return new Response("Inicia sesión", { status: 401 });
  const { texto, anexo } = await leerOnboarding(yo);
  if (!texto || !anexo) return new Response("Primero completa tus datos.", { status: 404 });
  try {
    const pdf = await crearPdfContrato({ texto, anexo, firma: null });
    const nombre = `Contrato Codigo Maestria ${texto.programa === "vip" ? "VIP" : "Grupal"} (borrador).pdf`;
    return new Response(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombre}"`, "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    console.error("No se pudo crear el borrador del contrato", yo.id, e instanceof Error ? e.message : e);
    return new Response("No hemos podido preparar el contrato. Inténtalo de nuevo en un momento.", { status: 500 });
  }
}

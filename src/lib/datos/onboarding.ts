// Lo que necesita la pantalla «Antes de empezar» (pieza 2, 27 nov) y la puerta de la plataforma: qué paso falta, los
// datos guardados, el texto del contrato que le toca y su Anexo A. Lee con la sesión del alumno (RLS: solo lo suyo).
import "server-only";
import { cache } from "react";
import { anexoDe, type Anexo } from "@/lib/contratos/anexo";
import { textoContrato, VERSION_CONTRATO, type Programa, type TextoContrato } from "@/lib/contratos/textos";
import type { Perfil } from "@/lib/dal";
import { firmaContrato, pasoPendiente, type FilaOnboardingCompleta, type Paso } from "@/lib/onboarding/estado";
import { clienteServidor } from "@/lib/supabase/servidor";

export type ContratoFirmado = { id: string; programa: Programa; version: string; firmado_en: string };
export type EstadoOnboarding = {
  paso: Paso | null;
  datos: FilaOnboardingCompleta | null;
  firmaContrato: boolean;            // completo: Grupal o VIP; el Club no firma
  whatsappConocido: string | null;   // el de la solicitud de acceso, para no pedirlo dos veces
  texto: TextoContrato | null;
  anexo: Anexo | null;
  firmado: ContratoFirmado | null;   // el vigente (para el perfil y la descarga)
};

const NADA: EstadoOnboarding = { paso: null, datos: null, firmaContrato: false, whatsappConocido: null, texto: null, anexo: null, firmado: null };

// Una vez por petición (la puerta y la página lo piden a la vez)
export const leerOnboarding = cache(async (yo: Perfil): Promise<EstadoOnboarding> => {
  if (yo.rol !== "alumno") return NADA;
  const supabase = await clienteServidor();
  const [ob, contrato, sus, perfil] = await Promise.all([
    supabase.from("onboarding").select("*").eq("alumno_id", yo.id).maybeSingle(),
    supabase.from("contratos").select("id, programa, version, firmado_en, vigente").eq("alumno_id", yo.id).eq("vigente", true).maybeSingle(),
    supabase.from("suscripciones").select("opcion, creado_en").eq("alumno_id", yo.id).eq("plan", "completo").order("creado_en").limit(1).maybeSingle(),
    supabase.from("perfiles").select("whatsapp").eq("id", yo.id).maybeSingle(),
  ]);
  const datos = (ob.data as FilaOnboardingCompleta | null) ?? null;
  const c = contrato.data as (ContratoFirmado & { vigente: boolean }) | null;
  const firma = firmaContrato(yo);
  const programa = firma ? datos?.programa ?? null : null;
  return {
    paso: pasoPendiente(yo, datos, c, VERSION_CONTRATO),
    datos,
    firmaContrato: firma,
    whatsappConocido: (perfil.data?.whatsapp as string | null) ?? null,
    texto: programa ? textoContrato(programa) : null,
    anexo: programa && datos ? anexoDe({
      perfil: { email: yo.email, fecha_alta: yo.fecha_alta },
      onboarding: datos,
      suscripcion: sus.data ? { opcion: sus.data.opcion as string, inicio: sus.data.creado_en as string } : null,
    }) : null,
    firmado: c ? { id: c.id, programa: c.programa, version: c.version, firmado_en: c.firmado_en } : null,
  };
});

// Sin datos o sin contrato no hay contenido, tampoco por URL directa (la API del vídeo, recursos y archivos)
export async function bloqueadoPorOnboarding(yo: Perfil): Promise<boolean> {
  const { paso } = await leerOnboarding(yo);
  return paso === "datos" || paso === "contrato";
}

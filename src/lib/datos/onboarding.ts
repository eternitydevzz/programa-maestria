// Lo que necesita la pantalla «Antes de empezar» (pieza 2, 27 nov; mejoras 5 y 5b, 1 dic) y la puerta de la plataforma:
// qué paso falta, los datos guardados, el contrato que le toca con su Anexo A, el vídeo de bienvenida (solo en su paso) y
// el grupo de WhatsApp (solo en su paso, después de firmar). Lee con la sesión del alumno (RLS: solo lo suyo).
import "server-only";
import { embedFirmado } from "@/lib/bunny/cliente";
import { enlaceGrupo, VIDEO_BIENVENIDA_ID } from "@/lib/onboarding/bienvenida";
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
  firmaContrato: boolean;            // todos los alumnos (5b)
  eligePrograma: boolean;            // el completo elige Grupal o VIP; el Club firma el suyo
  whatsappConocido: string | null;   // el de la solicitud de acceso, para no pedirlo dos veces
  texto: TextoContrato | null;
  anexo: Anexo | null;
  firmado: ContratoFirmado | null;   // el vigente (para el perfil y la descarga)
  videoUrl: string | null;           // solo en el paso «video» (firma de Bunny de 5 min)
  grupoUrl: string | null;           // solo en el paso «grupo»: el enlace nunca sale antes de firmar (5b)
};

const NADA: EstadoOnboarding = { paso: null, datos: null, firmaContrato: false, eligePrograma: false, whatsappConocido: null, texto: null, anexo: null, firmado: null, videoUrl: null, grupoUrl: null };

// Una vez por petición (la puerta y la página lo piden a la vez)
export const leerOnboarding = cache(async (yo: Perfil): Promise<EstadoOnboarding> => {
  if (yo.rol !== "alumno") return NADA;
  const supabase = await clienteServidor();
  const [ob, contrato, sus, perfil] = await Promise.all([
    supabase.from("onboarding").select("*").eq("alumno_id", yo.id).maybeSingle(),
    supabase.from("contratos").select("id, programa, version, firmado_en, vigente").eq("alumno_id", yo.id).eq("vigente", true).maybeSingle(),
    // La suscripción de su plan: la del completo (cuotas) o la del Club (cuota al mes o al año)
    supabase.from("suscripciones").select("opcion, creado_en").eq("alumno_id", yo.id).eq("plan", yo.plan ?? "membresia").order("creado_en").limit(1).maybeSingle(),
    supabase.from("perfiles").select("whatsapp").eq("id", yo.id).maybeSingle(),
  ]);
  const datos = (ob.data as FilaOnboardingCompleta | null) ?? null;
  const c = contrato.data as (ContratoFirmado & { vigente: boolean }) | null;
  const firma = firmaContrato(yo);
  const programa = firma ? datos?.programa ?? null : null;
  const paso = pasoPendiente(yo, datos, c, VERSION_CONTRATO);
  return {
    paso,
    datos,
    firmaContrato: firma,
    eligePrograma: yo.plan === "completo",
    whatsappConocido: (perfil.data?.whatsapp as string | null) ?? null,
    texto: programa ? textoContrato(programa) : null,
    anexo: programa && datos ? anexoDe({
      perfil: { email: yo.email, fecha_alta: yo.fecha_alta },
      onboarding: datos,
      suscripcion: sus.data ? { opcion: sus.data.opcion as string, inicio: sus.data.creado_en as string } : null,
    }) : null,
    firmado: c ? { id: c.id, programa: c.programa, version: c.version, firmado_en: c.firmado_en } : null,
    videoUrl: paso === "video" ? embedFirmado(VIDEO_BIENVENIDA_ID)?.url ?? null : null,
    grupoUrl: paso === "grupo" ? enlaceGrupo(process.env.WHATSAPP_GRUPO_URL) : null,
  };
});

// Sin preguntas o sin contrato no hay contenido, tampoco por URL directa (la API del vídeo, recursos y archivos)
export async function bloqueadoPorOnboarding(yo: Perfil): Promise<boolean> {
  const { paso } = await leerOnboarding(yo);
  return paso === "preguntas" || paso === "contrato";
}

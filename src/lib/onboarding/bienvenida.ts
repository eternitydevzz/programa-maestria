// Vídeo de bienvenida y grupo de WhatsApp del onboarding (mejora 5, 1 dic). El vídeo se bajó de GHL y está en Bunny
// (copia del original en ACADEMY/respaldos/video-bienvenida/). El enlace del grupo NO va en el código: el repo es
// público y con él cualquiera entraría al grupo. Está en la variable WHATSAPP_GRUPO_URL (Vercel) y solo lo lee el servidor.
export const VIDEO_BIENVENIDA_ID = "a8130884-8a49-4c99-bd3d-c9868e21b5c7";

// Solo enlaces de invitación de WhatsApp; cualquier otra cosa se ignora
export function enlaceGrupo(valor: string | undefined): string | null {
  const v = valor?.trim() ?? "";
  return /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,40}$/.test(v) ? v : null;
}

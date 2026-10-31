// Firmas de Bunny Stream (plan §5.17.3). Funciones puras: sin red ni variables de entorno, para poder probarlas.
// Embed: token = SHA256_HEX(clave del token + videoId + expires), expires en segundos Unix
//   (https://docs.bunny.net/stream/token-authentication).
// Subida TUS: firma = SHA256_HEX(libreria + apiKey + expira + videoId)
//   (https://docs.bunny.net/stream/tus-resumable-uploads).
import { createHash } from "node:crypto";

export const VIDA_EMBED_S = 5 * 60;   // el enlace del reproductor caduca a los 5 minutos
export const VIDA_SUBIDA_S = 6 * 60 * 60; // la firma TUS dura 6 h: un vídeo largo con mala conexión tarda

const sha256 = (texto: string) => createHash("sha256").update(texto).digest("hex");

// Los ID de vídeo de Bunny son UUID; así nunca se mete nada raro en la URL
export const ID_VIDEO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function urlEmbed(o: { libreria: string; videoId: string; clave: string; ahoraS: number }): { url: string; expira: number } {
  const expira = o.ahoraS + VIDA_EMBED_S;
  const token = sha256(o.clave + o.videoId + expira);
  const url = `https://iframe.mediadelivery.net/embed/${encodeURIComponent(o.libreria)}/${encodeURIComponent(o.videoId)}?token=${token}&expires=${expira}&preload=true&responsive=true`;
  return { url, expira };
}

export function firmaSubida(o: { libreria: string; apiKey: string; videoId: string; ahoraS: number }): { firma: string; expira: number } {
  const expira = o.ahoraS + VIDA_SUBIDA_S;
  return { firma: sha256(o.libreria + o.apiKey + expira + o.videoId), expira };
}

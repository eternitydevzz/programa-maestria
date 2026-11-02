// Bunny Stream en el servidor (plan §5.17.3). Las claves nunca salen de aquí: al navegador solo llegan URL y firmas.
import "server-only";
import { entorno } from "@/lib/entorno";
import { firmaSubida, ID_VIDEO, urlEmbed } from "@/lib/bunny/firma";

type Config = { libreria: string; apiKey: string; clave: string };

export function configBunny(): Config | null {
  const e = entorno();
  if (!e.BUNNY_LIBRARY_ID || !e.BUNNY_API_KEY || !e.BUNNY_TOKEN_KEY) return null;
  return { libreria: e.BUNNY_LIBRARY_ID, apiKey: e.BUNNY_API_KEY, clave: e.BUNNY_TOKEN_KEY };
}

const ahoraS = () => Math.floor(Date.now() / 1000);

export function embedFirmado(videoId: string): { url: string; expira: number } | null {
  const c = configBunny();
  if (!c || !ID_VIDEO.test(videoId)) return null;
  return urlEmbed({ libreria: c.libreria, videoId, clave: c.clave, ahoraS: ahoraS() });
}

// Crea el vídeo vacío en la librería y devuelve lo que necesita tus-js-client para subirlo directo a Bunny
export async function prepararSubida(titulo: string): Promise<{ videoId: string; libreria: string; firma: string; expira: number }> {
  const c = configBunny();
  if (!c) throw new Error("Bunny no está configurado");
  const r = await fetch(`https://video.bunnycdn.com/library/${c.libreria}/videos`, {
    method: "POST",
    headers: { AccessKey: c.apiKey, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ title: titulo.slice(0, 200) }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Bunny respondió ${r.status} al crear el vídeo`);
  const { guid } = (await r.json()) as { guid?: string };
  if (!guid || !ID_VIDEO.test(guid)) throw new Error("Bunny no devolvió el ID del vídeo");
  const { firma, expira } = firmaSubida({ libreria: c.libreria, apiKey: c.apiKey, videoId: guid, ahoraS: ahoraS() });
  return { videoId: guid, libreria: c.libreria, firma, expira };
}

// Foto de perfil (§16): se mira el contenido real (los primeros bytes), no la extensión ni el tipo que manda
// el navegador; máximo 5 MB; se vuelve a codificar a webp 512×512 (cuadrada, sin metadatos ni GPS).
import sharp from "sharp";

export const FOTO_MAX_BYTES = 5 * 1024 * 1024;
export type TipoImagen = "jpg" | "png" | "webp";

export function tipoImagen(b: Uint8Array): TipoImagen | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "png";
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "webp";
  return null;
}

// Imagen de la Comunidad (Cristian, 4 nov): mismo control que la foto de perfil, sin recortar: como mucho 1600 px de lado,
// webp, sin metadatos ni GPS. El bucket «comunidad» admite hasta 2 MB: si pasa, se baja la calidad una vez.
export async function prepararImagen(b: Uint8Array): Promise<{ ok: true; webp: Buffer } | { ok: false; mensaje: string }> {
  if (b.length === 0) return { ok: false, mensaje: "Una de las imágenes está vacía." };
  if (b.length > FOTO_MAX_BYTES) return { ok: false, mensaje: "Cada imagen puede pesar como mucho 5 MB." };
  if (!tipoImagen(b)) return { ok: false, mensaje: "Las imágenes tienen que ser JPG, PNG o WebP." };
  try {
    const hacer = (calidad: number) => sharp(b, { limitInputPixels: 40_000_000 }).rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: calidad }).toBuffer();
    let webp = await hacer(80);
    if (webp.length > 2 * 1024 * 1024) webp = await hacer(60);
    if (webp.length > 2 * 1024 * 1024) return { ok: false, mensaje: "Una de las imágenes es demasiado grande. Prueba con otra." };
    return { ok: true, webp };
  } catch {
    return { ok: false, mensaje: "No hemos podido leer una de las imágenes. Prueba con otra." };
  }
}

// Devuelve el webp listo para guardar o el motivo del rechazo (en palabras para el alumno)
export async function prepararFoto(b: Uint8Array): Promise<{ ok: true; webp: Buffer } | { ok: false; mensaje: string }> {
  if (b.length === 0) return { ok: false, mensaje: "Elige una foto." };
  if (b.length > FOTO_MAX_BYTES) return { ok: false, mensaje: "La foto pesa más de 5 MB." };
  if (!tipoImagen(b)) return { ok: false, mensaje: "La foto tiene que ser JPG, PNG o WebP." };
  try {
    // limitInputPixels: una imagen de pocos KB que dice medir 50.000×50.000 no tumba el servidor
    const webp = await sharp(b, { limitInputPixels: 40_000_000 }).rotate().resize(512, 512, { fit: "cover" }).webp({ quality: 85 }).toBuffer();
    return { ok: true, webp };
  } catch {
    return { ok: false, mensaje: "No hemos podido leer esa foto. Prueba con otra." };
  }
}

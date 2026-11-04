// Reduce una imagen en el navegador antes de enviarla (Comunidad, 4 nov): como mucho 1600 px de lado, en webp (o jpg si el
// navegador no sabe hacer webp, como Safari antiguo). Así 4 imágenes caben en una sola petición al servidor, que las vuelve
// a comprobar y a codificar (prepararImagen). Si el navegador no puede leerla (p. ej. HEIC en Chrome), devuelve null.
export const LADO_MAX = 1600;
export const ENVIO_MAX_BYTES = 4 * 1024 * 1024;   // lo que cabe en una petición a Vercel con margen

export async function comprimirImagen(archivo: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
    const ancho = Math.max(1, Math.round(bitmap.width * escala));
    const alto = Math.max(1, Math.round(bitmap.height * escala));
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext("2d")?.drawImage(bitmap, 0, 0, ancho, alto);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/webp", 0.82));
    const final = blob?.type === "image/webp" ? blob : await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/jpeg", 0.85));
    if (!final) return null;
    const ext = final.type === "image/webp" ? "webp" : "jpg";
    return new File([final], `imagen.${ext}`, { type: final.type });
  } catch {
    return null;
  }
}

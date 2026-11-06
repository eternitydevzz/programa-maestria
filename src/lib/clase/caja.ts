// Recuadro de arriba de la clase (VistaClase): reproductor, aviso de vídeo pendiente o nada. Un recurso sin vídeo no
// lleva recuadro (Cristian, 6 nov): sus archivos ya salen en su pestaña y «Archivo pendiente de subir» engañaba.
export type CajaClase = "video" | "pendiente" | "nada";

export function cajaDeClase(tipo: string, videoId: string | null | undefined): CajaClase {
  if (videoId) return "video";
  return tipo === "recurso" ? "nada" : "pendiente";
}

// El anuncio activo en Inicio (plan §7.3; solo en Inicio, Cristian 31 oct). Lo coloca el director en Inicio (contrato 3).
// Sin anuncio en fecha, no pinta nada. Con la sesión: RLS solo da los activos, en fecha y a quien tiene acceso.
import { leerAnuncioActivo } from "@/lib/datos/panel";
import { TarjetaAnuncio } from "./TarjetaAnuncio";

export async function AnuncioActivo() {
  const a = await leerAnuncioActivo();
  return a ? <TarjetaAnuncio titulo={a.titulo} texto={a.texto} enlace={a.enlace} /> : null;
}

"use client";
// Buscador propio de una sección (copiado de buscadorSeccion() de la Biblioteca, web/comun.js): filtra solo esa
// lista, sin acentos ni mayúsculas, y si no hay nada lo dice. La lista la filtra quien lo usa con «coincide».
import { Icon } from "@/components/Icon";

export const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const coincide = (texto: string, busca: string) => !busca.trim() || normalizar(texto).includes(normalizar(busca));

type Props = { valor: string; onCambio: (v: string) => void; placeholder: string; sinResultados?: boolean };

export function BuscadorSeccion({ valor, onCambio, placeholder, sinResultados }: Props) {
  return (
    <>
      <label className="buscar buscar-seccion">
        <Icon nombre="buscar" />
        <input type="search" value={valor} onChange={(e) => onCambio(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoComplete="off" />
      </label>
      {sinResultados && <p className="sin-resultados-seccion" role="status">No hay nada con esa palabra en esta sección.</p>}
    </>
  );
}

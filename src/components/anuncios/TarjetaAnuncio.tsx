// Tarjeta del anuncio (maqueta inicio.html, «04 · Esta semana»: article.t.glass con «Anuncio», título y texto). La usan
// Inicio (AnuncioActivo) y la vista previa del panel. Texto plano: nada de HTML del panel.
import Link from "next/link";

export function TarjetaAnuncio({ titulo, texto, enlace, vista }: { titulo: string; texto: string; enlace: string | null; vista?: boolean }) {
  const externo = enlace?.startsWith("https://");
  return (
    <article className={`t glass anuncio${vista ? " vista" : ""}`}>
      <span className="mono">Anuncio</span>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {enlace && (externo
        ? <a href={enlace} target="_blank" rel="noopener noreferrer" className="enlace-mas">Ver más →</a>
        : <Link href={enlace} className="enlace-mas">Ver más →</Link>)}
    </article>
  );
}

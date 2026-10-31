"use client";
// Panel de GitHub de cada sistema (clonar / ir al repo) y la guía con sus botones «COPIAR» activos.
import { useState, type MouseEvent } from "react";
import { Icon } from "@/components/Icon";
import { contarApertura } from "@/lib/acciones/sistemas";

// Portapapeles moderno y, si el navegador lo bloquea, el método clásico con un textarea temporal
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = texto;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function Repo({ url, nombre, slug }: { url: string; nombre: string; slug: string }) {
  const [copiado, setCopiado] = useState(false);
  const comando = `git clone ${url}.git`;
  const alCopiar = async () => {
    setCopiado(await copiar(comando));
    setTimeout(() => setCopiado(false), 1800);
  };
  // Botón en vez de <a href> para que la URL no aparezca abajo del navegador al pasar el ratón
  // y cuenta la apertura para Panel → Sistemas (sin esperar: si falla, el repo se abre igual)
  const irAlRepo = () => {
    window.open(url, "_blank", "noopener,noreferrer");
    contarApertura(slug).catch(() => {});
  };

  return (
    <section className="repo glass">
      <span className="gh">
        <Icon nombre="github" />
      </span>
      <div style={{ minWidth: 0 }}>
        <strong>Código de {nombre} en GitHub</strong>
        <div className="clonar">
          <code>
            <b>$</b> git clone <span className="censura">{url}.git</span>
          </code>
          <button type="button" onClick={alCopiar} aria-live="polite">
            <Icon nombre={copiado ? "check" : "copiar"} /> {copiado ? "Copiado" : "Copiar"}
          </button>
        </div>
      </div>
      <div className="repo-botones">
        <button type="button" className="btn" onClick={irAlRepo}>
          <Icon nombre="github" /> Ir al repo
        </button>
        <button type="button" className="btn-sec" onClick={alCopiar}>
          <Icon nombre="terminal" /> Clonar repo
        </button>
      </div>
    </section>
  );
}

// Repos privados (github.com/usuario/repo) escritos como texto: se difuminan para enseñarlos en directo.
// El lookbehind evita tocar URLs dentro de atributos (href="https://github.com/...").
export const REPO_EN_TEXTO = /(?<!["/])(?:https:\/\/)?github\.com\/(?!ggml-org\/|microsoft\/)[\w.-]+\/[\w.-]*[\w-]/g; // sin el punto final de la frase
const censurarRepos = (html: string) => html.replace(REPO_EN_TEXTO, (m) => `<span class="censura">${m}</span>`);

// El HTML viene de las guías del original (data/sistemas.json, sin <script>): contenido propio, no de usuarios.
export function GuiaHtml({ html }: { html: string }) {
  const censurado = censurarRepos(html);
  const alClick = async (e: MouseEvent<HTMLElement>) => {
    const boton = (e.target as HTMLElement).closest("button");
    const codigo = boton?.closest("div:has(> pre)")?.querySelector("pre")?.textContent;
    if (!boton || !codigo) return;
    const etiqueta = boton.querySelector("span") ?? boton;
    etiqueta.textContent = (await copiar(codigo)) ? "COPIADO" : "NO SE PUDO";
    setTimeout(() => (etiqueta.textContent = "COPIAR"), 1600);
  };
  return <article className="lectura glass" onClick={alClick} dangerouslySetInnerHTML={{ __html: censurado }} />;
}

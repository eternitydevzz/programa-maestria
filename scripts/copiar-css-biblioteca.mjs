// Uso: node scripts/copiar-css-biblioteca.mjs  (lee ../Biblioteca de recursos/web y escribe src/styles/biblioteca-original.css)
//      node scripts/copiar-css-biblioteca.mjs --guia  (solo guia.css, la página de cada guía → src/styles/guia-original.css)
// Otra carpeta de la Biblioteca: BIBLIOTECA_WEB=/ruta/a/biblioteca-maestria/web/ node scripts/copiar-css-biblioteca.mjs
// Copia el CSS de la Biblioteca original (Biblioteca de recursos/web) encerrado en .bib-o (Cristian, 3 nov: «copia exacta»)
import fs from "node:fs";
const W = process.env.BIBLIOTECA_WEB ?? "/Users/cristianortiz/PROYECTOS/GENERAL/Biblioteca de recursos/web/";
const FUERA = /^(:root|\*|html|body|a|img|main|section|\.fondo|\.cab|\.marca|\.redes|\.red|\.nuevo|\.punto|\.progreso|\.bandera|\*::-webkit-scrollbar|\.tema-boton)\b/;
function bloques(css) { // reglas de primer nivel, con @media enteras
  const out = []; let i = 0;
  while (i < css.length) {
    const ab = css.indexOf("{", i); if (ab < 0) break;
    let prof = 0, j = ab;
    for (; j < css.length; j++) { if (css[j] === "{") prof++; else if (css[j] === "}") { prof--; if (prof === 0) break; } }
    out.push([css.slice(i, ab).trim(), css.slice(ab + 1, j)]); i = j + 1;
  }
  return out;
}
const sinComent = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const CLARO = '[data-tema="claro"]';
function prefijar(sel) {
  return sel.split(",").map((s) => s.trim()).filter((s) => s && !FUERA.test(s.replace(CLARO, "").trim() || "x")).map((s) => {
    if (!s.startsWith(CLARO)) return `.bib-o ${s}`;
    const resto = s.slice(CLARO.length).trim();   // el claro de la original = academy sin modo oscuro
    return resto ? `:root:not([data-tema="oscuro"]) .bib-o ${resto}` : ':root:not([data-tema="oscuro"]) .bib-o';
  }).join(", ");
}
function convertir(css) {
  let r = "";
  for (const [sel, cuerpo] of bloques(sinComent(css))) {
    if (sel.startsWith("@keyframes")) { r += `${sel} {${cuerpo}}\n`; continue; }
    if (sel.startsWith("@media") || sel.startsWith("@supports")) { const dentro = convertir(cuerpo); if (dentro.trim()) r += `${sel} {\n${dentro}}\n`; continue; }
    if (sel.startsWith("@")) continue;
    const p = prefijar(sel); if (p) r += `${p} {${cuerpo.trim()}}\n`;
  }
  return r;
}
if (process.argv[2] === "--guia") {
  const guia = `/* Ficha de cada guía: copia exacta de la original (Biblioteca de recursos/web/guia.css), dentro de .bib-o (Cristian, 3 nov).
   Generado con «node scripts/copiar-css-biblioteca.mjs --guia»: no editar a mano. Su modo claro ya está en biblioteca-original.css
   (tema.css) y los ajustes para academy, en guia-ajustes.css. */
${convertir(fs.readFileSync(W + "guia.css", "utf8"))}`;
  fs.writeFileSync(process.argv[3] ?? "src/styles/guia-original.css", guia);
  console.log(guia.split("\n").length, "líneas");
  process.exit(0);
}
const rutas = fs.readFileSync(W + "menu.css", "utf8");
const salida = `/* Biblioteca: copia exacta de la original (Biblioteca de recursos/web: base.css, biblioteca.css y menu.css (rutas, ruta recomendada, últimos posts)),
   todo dentro de .bib-o para no tocar el resto de academy (Cristian, 3 nov). Generado con un script: no editar a mano lo
   de abajo; los ajustes propios van al final. */
${convertir(fs.readFileSync(W + "base.css", "utf8"))}
${convertir(fs.readFileSync(W + "biblioteca.css", "utf8"))}
${convertir(rutas)}
/* Modo claro de la original (tema.css), en academy cuando no está en oscuro */
${convertir(fs.readFileSync(W + "tema.css", "utf8"))}`;
fs.writeFileSync(process.argv[2] ?? "src/styles/biblioteca-original.css", salida);
console.log(salida.split("\n").length, "líneas");

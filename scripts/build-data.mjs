// Convierte lo extraído de system.codigomaestria.com (../data-raw) en los JSON que usa la app.
// Uso: node scripts/build-data.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const RAW = new URL("../../data-raw/", import.meta.url);
// Ojo: volver a ejecutarlo pisa lo que se haya cambiado desde el administrador.
const OUT = new URL("../data/", import.meta.url);

const leer = (archivo) => {
  const texto = readFileSync(new URL(archivo, RAW), "utf8");
  return JSON.parse(texto.slice(texto.indexOf("{")));
};

// "FASE 2 · SEMANAS 6-7 · 14 CLASES" -> { fase: 2, semanas: "Semanas 6-7", totalClases: 14 }
const leerMeta = (linea) => {
  const [fase, semanas, clases] = linea.split("·").map((t) => t.trim());
  const capital = semanas.charAt(0) + semanas.slice(1).toLowerCase();
  return { fase: Number(fase.replace(/\D/g, "")), semanas: capital, totalClases: Number(clases.replace(/\D/g, "")) };
};

const leerClase = (raw) => {
  const tipo = raw.parts[2].split("·")[1].trim(); // GRABADA | RECURSO
  const i = raw.detail.indexOf("ACTIVO QUE TE LLEVÁS");
  return {
    num: raw.num,
    titulo: raw.title,
    tipo: tipo === "RECURSO" ? "recurso" : "grabada",
    activo: i >= 0 ? raw.detail[i + 1] : null,
  };
};

const classroom = leer("classroom.json");
const modulos = classroom.modules.map((m) => {
  const [estado, codigo, titulo, metaLinea] = m.card;
  return {
    slug: m.slug,
    codigo,
    titulo,
    estado: estado === "NUEVO" ? "nuevo" : "disponible",
    ...leerMeta(metaLinea),
    portada: `/portadas/${m.slug.replace(/^m0?/, "m")}.webp`,
    grupos: m.groups.map((g) => ({ nombre: g.label, clases: g.lessons.map(leerClase) })),
  };
});

// El bonus B01 en el original enlaza a "En vivo" (aquí Calendario) y no tiene páginas de clase.
const bonus = [
  {
    slug: "b01",
    codigo: "B01",
    titulo: "Acompañamiento en vivo (grabaciones)",
    estado: "disponible",
    fase: null,
    semanas: "Semanas 1-24",
    totalClases: 6,
    portada: "/portadas/b1.webp",
    enlace: "/calendario",
    grupos: [],
  },
];

const sistemasRaw = leer("sistemas.json");
const sistemas = sistemasRaw.sistemas.map((s) => {
  const c = s.card;
  return {
    slug: s.slug,
    nombre: c[0],
    plataforma: c[2],
    nivel: c[3],
    descripcion: c[5],
    stack: c.slice(6, -3),
    tiempo: c[c.length - 3],
    indice: s.toc.filter((t) => t.id),
    html: s.html.replace(/<script[\s\S]*?<\/script>/gi, ""),
  };
});

mkdirSync(OUT, { recursive: true });
writeFileSync(new URL("modulos.json", OUT), JSON.stringify({ modulos, bonus }, null, 2));
writeFileSync(new URL("sistemas.json", OUT), JSON.stringify({ intro: sistemasRaw.intro, sistemas }, null, 2));

const total = modulos.reduce((n, m) => n + m.grupos.reduce((k, g) => k + g.clases.length, 0), 0);
console.log(`modulos: ${modulos.length} · clases: ${total} · bonus: ${bonus.length} · sistemas: ${sistemas.length}`);

// Copia la Biblioteca entera a Programa (Fase 6 · A3b, plan §7.20): las 10 secciones a la tabla «recursos», los 58 PDF
// de las guías al bucket privado «biblioteca» y sus portadas al bucket público «portadas» (biblioteca/<archivo>.webp).
// Uso: node --env-file=.env.local scripts/importar-biblioteca.mjs ["../Biblioteca de recursos"] [--sin-archivos]
// Se puede repetir: los recursos se actualizan por su slug (los relacionados de las clases no se pierden) y los archivos
// se sobrescriben. No borra nada. La conversión está en src/lib/recursos/biblioteca.ts (probada con Vitest).
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import vm from "node:vm";
import { createClient } from "@supabase/supabase-js";
import { convertirBiblioteca } from "../src/lib/recursos/biblioteca.ts";

const args = process.argv.slice(2);
const carpeta = resolve(args.find((a) => !a.startsWith("--")) ?? "../Biblioteca de recursos");
const sinArchivos = args.includes("--sin-archivos");
const parar = (m) => { console.error(m); process.exit(1); };
if (!existsSync(join(carpeta, "web", "datos.js"))) parar(`No encuentro la Biblioteca en ${carpeta} (falta web/datos.js).`);
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) parar("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY: ejecútalo con --env-file=.env.local.");

// Los datos de la Biblioteca son scripts del navegador («var X = [...]»): se ejecutan en una caja aparte, en orden
const caja = {};
vm.createContext(caja);
for (const f of ["guias.js", "guias-web.js", "prompts.js", "herramientas.js", "rutas.js", "datos.js"])
  vm.runInContext(readFileSync(join(carpeta, "web", f), "utf8").replace(/^var /gm, "globalThis."), caja, { filename: f });
const portfolio = readFileSync(join(carpeta, "repos.html"), "utf8").match(/portfolio = `([^`]*)`/)?.[1];
if (!portfolio) parar("No encuentro la lista de repos (portfolio) en repos.html.");

const filas = convertirBiblioteca({ ...caja, portfolio });
const cuenta = filas.reduce((c, f) => ({ ...c, [f.tipo]: (c[f.tipo] ?? 0) + 1 }), {});
console.log(`Biblioteca: ${filas.length} recursos →`, cuenta);

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
console.log(`Destino: ${process.env.SUPABASE_URL}`);

// 1) Archivos de las guías PDF (antes que las filas: una guía sin su PDF no se publica a medias)
if (!sinArchivos) {
  let pdf = 0, portadas = 0;
  const fallos = [];
  for (const f of filas.filter((x) => x.tipo === "Guía")) {
    const guia = caja.GUIAS.find((g) => g.slug === f.slug);
    for (const [origen, destino, bucket, tipo] of [[guia?.pdf, f.datos.pdf, "biblioteca", "application/pdf"], [guia?.img, f.datos.portada, "portadas", "image/webp"]]) {
      if (!origen || !destino) continue;
      const ruta = join(carpeta, origen);
      if (!existsSync(ruta)) { fallos.push(`${f.slug}: no existe ${origen}`); continue; }
      const { error } = await supabase.storage.from(bucket).upload(destino, readFileSync(ruta), { contentType: tipo, upsert: true });
      if (error) fallos.push(`${f.slug} (${bucket}): ${error.message}`);
      else if (bucket === "biblioteca") pdf++;
      else portadas++;
    }
  }
  console.log(`Archivos: ${pdf} PDF y ${portadas} portadas subidos.`);
  if (fallos.length) { console.error(`Con error (${fallos.length}):\n  ${fallos.join("\n  ")}`); process.exitCode = 1; }
}

// 2) Filas: de 100 en 100, actualizando por slug
let guardadas = 0;
for (let i = 0; i < filas.length; i += 100) {
  const { error } = await supabase.from("recursos").upsert(filas.slice(i, i + 100), { onConflict: "slug" });
  if (error) parar(`No se pudieron guardar los recursos (${i}–${i + 99}): ${error.message}`);
  guardadas += Math.min(100, filas.length - i);
}
const { count } = await supabase.from("recursos").select("id", { count: "exact", head: true });
console.log(`Recursos guardados: ${guardadas}. En la tabla ahora: ${count}.`);

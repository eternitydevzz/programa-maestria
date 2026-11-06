// Sube los manuales de Maestria Pro (data/maestria-pro/*.json, en orden de nombre) a la tabla «recursos» con el tipo
// «Maestria Pro» (Cristian, 6 nov: solo para alumnos de Programa, no en la biblioteca pública).
// Uso: node --env-file=<archivo con SUPABASE_URL y SUPABASE_SECRET_KEY> scripts/importar-maestria-pro.mjs
// Se puede repetir: actualiza por slug y no borra nada. La conversión está en src/lib/recursos/maestria-pro.ts (con test).
// Después hay que caducar la caché de la Biblioteca: GET /api/cron/biblioteca con el CRON_SECRET.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { filasMaestriaPro } from "../src/lib/recursos/maestria-pro.ts";

const parar = (m) => { console.error(m); process.exit(1); };
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) parar("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY.");

const dir = join(import.meta.dirname, "..", "data", "maestria-pro");
const guias = readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
const filas = filasMaestriaPro(guias);
console.log(`Maestria Pro: ${filas.length} manuales → ${process.env.SUPABASE_URL}`);

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { error } = await supabase.from("recursos").upsert(filas, { onConflict: "slug" });
if (error) parar(`No se pudieron guardar: ${error.message}`);
const { data } = await supabase.from("recursos").select("slug, tipo, titulo").eq("tipo", "Maestria Pro").order("slug");
console.log("En la base:", data);

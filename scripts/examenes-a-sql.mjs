// Convierte data/examenes/mXX.json en una migración (Fase 4, 27 nov), con el patrón de 202611030002_test_aprendiz.sql:
// si el módulo ya tiene test, cambia sus preguntas y su título (mismo id: quien lo aprobó lo sigue teniendo aprobado);
// si no, lo crea publicado. Guarda p, o, c y e; «fuente» solo sirve para revisar el examen y no se sube.
// Uso: node scripts/examenes-a-sql.mjs m02 [m03 …]   → supabase/migrations/<fecha>_examenes_m02_m03.sql
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const mods = process.argv.slice(2).map((m) => m.toLowerCase());
if (!mods.length || mods.some((m) => !/^m\d{2}$/.test(m))) {
  console.error("Uso: node scripts/examenes-a-sql.mjs m02 [m03 …]");
  process.exit(1);
}
const marca = new Date().toISOString().replace(/\D/g, "").slice(0, 12);
const partes = mods.map((m) => {
  const x = JSON.parse(readFileSync(join("data/examenes", `${m}.json`), "utf8"));
  const preguntas = JSON.stringify(x.preguntas.map(({ p, o, c, e }) => ({ p, o, c, e })), null, 1);
  if (preguntas.includes("$json$")) throw new Error(`${m}: el texto no puede contener $json$`);
  const titulo = x.titulo.replace(/'/g, "''");
  return `-- ${x.modulo} · ${x.titulo}
with m as (select id from public.modulos where codigo = '${x.modulo}'),
     nuevas as (select $json$${preguntas}$json$::jsonb as p),
     cambiado as (update public.tests t set preguntas = (select p from nuevas), titulo = '${titulo}'
                  from m where t.modulo_id = m.id returning t.id)
insert into public.tests (modulo_id, titulo, preguntas, estado)
select m.id, '${titulo}', (select p from nuevas), 'publicada' from m
where not exists (select 1 from cambiado);
`;
});
const archivo = join("supabase/migrations", `${marca}_examenes_${mods.join("_")}.sql`);
writeFileSync(archivo, `-- Exámenes de módulo (Fase 4, 27 nov; Jose: «que las preguntas tengan sentido»). Generado con\n-- scripts/examenes-a-sql.mjs desde data/examenes (ahí está la clase de la que sale cada pregunta).\n\n${partes.join("\n")}`);
console.log(archivo);

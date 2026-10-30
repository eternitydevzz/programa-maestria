// Crea (o deja como está) una cuenta del equipo de prueba en Supabase LOCAL para probar el panel.
// Uso: node --env-file=.env.local scripts/crear-admin-local.mjs [admin|editor|revisor]   (sin nada: admin)
// Guarda la contraseña generada en .env.local (TEST_<ROL>_EMAIL / TEST_<ROL>_CLAVE); no la escribe en pantalla.
// El editor es editor-local@test.dev: las pruebas de RLS crean su propio editor@test.dev dentro de una transacción.
import { appendFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  console.error("Este script solo funciona con Supabase local (SUPABASE_URL debe ser 127.0.0.1 o localhost).");
  process.exit(1);
}
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const rol = process.argv[2] ?? "admin";
if (!["admin", "editor", "revisor"].includes(rol)) {
  console.error("Rol no válido: usa admin, editor o revisor.");
  process.exit(1);
}
const ROL = rol.toUpperCase();
const email = rol === "admin" ? "admin@test.dev" : `${rol}-local@test.dev`;
const nombre = { admin: "Admin de prueba", editor: "Editor de prueba", revisor: "Revisor de prueba" }[rol];

const env = readFileSync(".env.local", "utf8");
let clave = env.match(new RegExp(`^TEST_${ROL}_CLAVE=(.+)$`, "m"))?.[1];
if (!clave) {
  clave = randomBytes(18).toString("base64url");
  appendFileSync(".env.local", `\n# ${nombre} de Supabase local (scripts/crear-admin-local.mjs)\nTEST_${ROL}_EMAIL=${email}\nTEST_${ROL}_CLAVE=${clave}\n`);
}

const { data: lista } = await admin.auth.admin.listUsers();
let usuario = lista.users.find((u) => u.email === email);
if (!usuario) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: clave, email_confirm: true });
  if (error) throw error;
  usuario = data.user;
}
const { error } = await admin.from("perfiles").upsert({ id: usuario.id, nombre, email, rol, plan: null, origen: "manual", es_prueba: true });
if (error) throw error;
console.log(`${nombre} listo: ${email} (contraseña en .env.local)`);

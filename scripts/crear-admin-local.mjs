// Crea (o deja como está) una cuenta de admin de prueba en Supabase LOCAL para probar el panel.
// Uso: node --env-file=.env.local scripts/crear-admin-local.mjs
// Guarda la contraseña generada en .env.local (TEST_ADMIN_EMAIL / TEST_ADMIN_CLAVE); no la escribe en pantalla.
import { appendFileSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  console.error("Este script solo funciona con Supabase local (SUPABASE_URL debe ser 127.0.0.1 o localhost).");
  process.exit(1);
}
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const email = "admin@test.dev";

const env = readFileSync(".env.local", "utf8");
let clave = env.match(/^TEST_ADMIN_CLAVE=(.+)$/m)?.[1];
if (!clave) {
  clave = randomBytes(18).toString("base64url");
  appendFileSync(".env.local", `\n# Admin de prueba de Supabase local (scripts/crear-admin-local.mjs)\nTEST_ADMIN_EMAIL=${email}\nTEST_ADMIN_CLAVE=${clave}\n`);
}

const { data: lista } = await admin.auth.admin.listUsers();
let usuario = lista.users.find((u) => u.email === email);
if (!usuario) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: clave, email_confirm: true });
  if (error) throw error;
  usuario = data.user;
}
const { error } = await admin.from("perfiles").upsert({ id: usuario.id, nombre: "Admin de prueba", email, rol: "admin", plan: null, origen: "manual", es_prueba: true });
if (error) throw error;
console.log(`Admin de prueba listo: ${email} (contraseña en .env.local)`);

// Genera supabase/seed.sql a partir de los datos de la demo (plan técnico §13).
// Uso: node scripts/sembrar-desde-json.mjs
// - 21 módulos en el orden de §2 del plan principal + B01 como tarjeta bonus.
// - Las 206 clases de la demo, publicadas, sin vídeo; las 2 últimas de cada módulo «solo programa completo».
// - Maestria Systems: una clase por sistema (9), todas «solo programa completo».
// - Los 7 sistemas de la demo con su guía; Ads Dashboard y Lead Tracking llegan en la Fase 7.
// - Ajustes iniciales (puntos, niveles, límites de Maestro y Simulador).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('..', import.meta.url).pathname;
const { modulos: demo, bonus } = JSON.parse(readFileSync(join(raiz, 'data/modulos.json'), 'utf8'));
const { sistemas: sistemasDemo } = JSON.parse(readFileSync(join(raiz, 'data/sistemas.json'), 'utf8'));

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `${q(JSON.stringify(v))}::jsonb`;
const arr = (a) => `array[${a.map(q).join(',')}]::text[]`;

// ⚠️ Códigos provisionales de los 4 módulos nuevos (Cristian los da al final). Solo se ven en pantalla:
// las URLs usan el slug, así que cambiarlos después es un UPDATE de una columna.
const NUEVOS = {
  'director-ai': { codigo: 'M18', titulo: 'Director AI' },
  'como-vender-en-usa': { codigo: 'M19', titulo: '¿Cómo vender en USA?' },
  'maestria-systems': { codigo: 'M20', titulo: 'Maestria Systems' },
  'gestion-de-clientes': { codigo: 'M21', titulo: 'Gestión de clientes' },
};
const porCodigo = Object.fromEntries(demo.map((m) => [m.codigo, m]));
const RENOMBRES = { M01: 'Primer paso Maestria', M12: 'Contenido y clones con IA' };

// Orden de §2: 6 abiertos desde la semana 1 y los otros 15, uno por semana (2…16), igual en los dos planes
const ORDEN = ['M01', 'director-ai', 'como-vender-en-usa', 'maestria-systems', 'M12', 'gestion-de-clientes',
  'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M13', 'M14', 'M15', 'M16', 'M17'];

const sql = [];
sql.push('-- Generado por scripts/sembrar-desde-json.mjs. No editar a mano: cambiar el script y volver a generarlo.');
sql.push('begin;');

// Sistemas -------------------------------------------------------------------
const SISTEMAS_FASE7 = [
  { slug: 'ads-dashboard', titulo: 'Ads Dashboard' },
  { slug: 'lead-tracking', titulo: 'Lead Tracking' },
];
sistemasDemo.forEach((s, i) => {
  const guiaRuta = join(raiz, 'data/guias', `${s.slug}.json`);
  const guia = existsSync(guiaRuta) ? JSON.parse(readFileSync(guiaRuta, 'utf8')) : {};
  const repo = (s.repo || '').split('/').pop() || s.slug;
  sql.push(`insert into public.sistemas (slug, titulo, resumen, nivel, plataforma, tiempo_instalacion, stack, repo_nombre, portada, guia, orden, estado)
values (${q(s.slug)}, ${q(s.nombre)}, ${q(s.descripcion)}, ${q(s.nivel)}, ${q(s.plataforma)}, ${q(s.tiempo)}, ${arr(s.stack || [])}, ${q(repo)}, ${q(s.portada || null)}, ${j(guia)}, ${i + 1}, 'publicada');`);
});

// Módulos, grupos y clases ------------------------------------------------------
let totalClases = 0;
ORDEN.forEach((clave, i) => {
  const orden = i + 1;
  const semana = i < 6 ? 1 : i - 4;
  const deDemo = porCodigo[clave];
  const nuevo = NUEVOS[clave];
  const slug = deDemo ? deDemo.slug : clave;
  const codigo = deDemo ? deDemo.codigo : nuevo.codigo;
  const titulo = deDemo ? (RENOMBRES[clave] || deDemo.titulo) : nuevo.titulo;
  const fase = deDemo ? deDemo.fase : null;   // los 4 nuevos reciben su fase en el panel
  const portada = deDemo ? deDemo.portada : null;
  sql.push(`insert into public.modulos (slug, codigo, titulo, fase, portada, orden, drip_membresia_semana, drip_completo_semana, estado)
values (${q(slug)}, ${q(codigo)}, ${q(titulo)}, ${fase ?? 'null'}, ${q(portada)}, ${orden}, ${semana}, ${semana}, 'publicada');`);

  if (deDemo) {
    deDemo.grupos.forEach((g, gi) => {
      sql.push(`insert into public.grupos (modulo_id, nombre, orden) select id, ${q(g.nombre)}, ${gi + 1} from public.modulos where slug = ${q(slug)};`);
    });
    const todas = deDemo.grupos.flatMap((g, gi) => g.clases.map((c) => ({ ...c, gi })));
    todas.forEach((c, ci) => {
      const soloCompleto = ci >= todas.length - 2;   // las 2 últimas, hasta que Cristian lo marque
      sql.push(`insert into public.clases (modulo_id, grupo_id, num, titulo, tipo, activo, orden, estado, solo_completo)
select m.id, g.id, ${q(c.num)}, ${q(c.titulo)}, ${q(c.tipo)}, ${q(c.activo ?? null)}, ${ci + 1}, 'publicada', ${soloCompleto}
from public.modulos m join public.grupos g on g.modulo_id = m.id and g.orden = ${c.gi + 1} where m.slug = ${q(slug)};`);
      totalClases++;
    });
  } else if (clave === 'maestria-systems') {
    sql.push(`insert into public.grupos (modulo_id, nombre, orden) select id, 'Sistemas', 1 from public.modulos where slug = 'maestria-systems';`);
    const lista = [...sistemasDemo.map((s) => ({ slug: s.slug, titulo: s.nombre })), ...SISTEMAS_FASE7];
    lista.forEach((s, si) => {
      const num = String(si + 1).padStart(2, '0');
      sql.push(`insert into public.clases (modulo_id, grupo_id, num, titulo, tipo, orden, estado, solo_completo, sistema_id)
select m.id, g.id, ${q(num)}, ${q(s.titulo)}, 'recurso', ${si + 1}, 'publicada', true, (select id from public.sistemas where slug = ${q(s.slug)})
from public.modulos m join public.grupos g on g.modulo_id = m.id where m.slug = 'maestria-systems';`);
      totalClases++;
    });
  }
  // Director AI, ¿Cómo vender en USA? y Gestión de clientes: vacíos («Próximamente»)
});

// B01: tarjeta bonus que lleva a Calendario → Grabaciones (en el Club, con candado de plan)
const b = bonus[0];
sql.push(`insert into public.modulos (slug, codigo, titulo, portada, orden, es_bonus, enlace, estado)
values (${q(b.slug)}, ${q(b.codigo)}, ${q(b.titulo)}, ${q(b.portada)}, ${ORDEN.length + 1}, true, ${q(b.enlace)}, 'publicada');`);

// Ajustes iniciales (editables en Panel → Ajustes) -------------------------------------
const ajustes = {
  puntos: { clase: 10, modulo: 50, entregable_enviado: 20, entregable_aprobado: 30, directo: 20, comentario: 5 },
  niveles: [
    { nivel: 'aprendiz', m: 'Aprendiz', f: 'Aprendiz', puntos: 300 },
    { nivel: 'explorador', m: 'Explorador', f: 'Exploradora', puntos: 600 },
    { nivel: 'mago', m: 'Mago', f: 'Maga', puntos: 1000 },
    { nivel: 'maestro', m: 'Maestro', f: 'Maestra', puntos: 1800, entregables_completo: 5, dias_club: 60 },
    { nivel: 'gran_maestro', m: 'Gran Maestro', f: 'Gran Maestra', puntos: 2500, entregables_completo: 10, dias_club: 120 },
  ],
  maestro_usos_dia: { membresia: 2, completo: 10 },
  simulador_llamadas_dia: 5,
  maestro_umbral_texto: 0.45,
  duracion_completo_meses: 6,
};
for (const [clave, valor] of Object.entries(ajustes)) {
  sql.push(`insert into public.ajustes (clave, valor) values (${q(clave)}, ${j(valor)}) on conflict (clave) do nothing;`); // las migraciones pueden haberla creado ya
}

sql.push('commit;');
writeFileSync(join(raiz, 'supabase/seed.sql'), sql.join('\n') + '\n');
console.log(`seed.sql: ${ORDEN.length} módulos + B01, ${totalClases} clases, ${sistemasDemo.length} sistemas, ${Object.keys(ajustes).length} ajustes`);

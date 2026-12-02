// «Mis notas» v2 (2 dic, mejora 12). Títulos de módulos y clases REALES de producción (M01 y M02); los TEXTOS de las
// notas son de ejemplo: las notas libres aún no existen y no se usan las de alumnos reales.
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const ICO = {
    mas: '<path d="M12 5v14M5 12h14"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    izq: '<path d="m15 18-6-6 6-6"/>', der: '<path d="m9 18 6-6-6-6"/>', basura: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    clase: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>', lapiz: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
  const NOTAS = [
    { id: 'l1', libre: true, titulo: 'Ideas de clientes para mi agencia', texto: 'Clínicas dentales de mi ciudad: web + reservas por WhatsApp.\nGimnasios: automatizar las altas y los recordatorios.\nPreguntar a Laura por la peluquería.', fecha: '2 dic' },
    { id: 'l2', libre: true, titulo: 'Prompts que me funcionan', texto: 'Antes de programar: «hazme preguntas hasta tenerlo 100 % claro».\nPara revisar: «¿qué podría fallar?».', fecha: '30 nov' },
    { id: 'l3', libre: true, titulo: 'Objetivo de diciembre', texto: 'Terminar Claude Code y tener 1 cliente de prueba antes del 31.', fecha: '28 nov' },
    { id: 'c1', modulo: 'Claude Code', num: '04', clase: 'Lo más importante de la IA: los 7 niveles', texto: 'Yo estoy en el nivel 2. Siguiente: guardar como skill lo que repito (los textos de bienvenida).', fecha: '1 dic' },
    { id: 'c2', modulo: 'Claude Code', num: '05', clase: 'CLAUDE.md: configura Claude una vez', texto: 'Poner en CLAUDE.md: idioma español, mi marca, que me pregunte antes de borrar nada.', fecha: '1 dic' },
    { id: 'c3', modulo: 'Claude Code', num: '03', clase: 'Instalar Claude Code: app, editor o terminal', texto: 'Instalado en la app de escritorio. La terminal me da miedo, volver a esta clase.', fecha: '27 nov' },
    { id: 'c4', modulo: 'Primer paso Maestria', num: '02', clase: 'Qué encontrarás dentro: mapa del programa de 24 semanas', texto: 'Semana 1–4: fundamentos. Mi meta: llegar a la semana 8 con una web hecha.', fecha: '20 nov' },
  ];
  const MODULOS = ['Primer paso Maestria', 'Claude Code'];
  const primera = (t) => t.split('\n')[0];
  // Chips: Todas · Mis notas (libres) · un chip por módulo
  const chips = (activo) => {
    const n = (f) => NOTAS.filter(f).length;
    const c = (id, etq, num) => `<button type="button" class="nv-chip" data-filtro="${id}" aria-pressed="${activo === id}">${etq}<span>${num}</span></button>`;
    return `<div class="nv-chips" role="group" aria-label="Filtrar notas">${c('todas', 'Todas', NOTAS.length)}${c('libres', 'Mis notas', n((x) => x.libre))}${MODULOS.map((m) => c(m, esc(m), n((x) => x.modulo === m))).join('')}</div>`;
  };
  const filtrar = (f, q = '') => NOTAS.filter((x) => (f === 'todas' || (f === 'libres' ? x.libre : x.modulo === f))
    && (`${x.titulo || ''} ${x.clase || ''} ${x.texto}`).toLowerCase().includes(q.toLowerCase()));
  const etiqueta = (x) => x.libre ? '<span class="nv-etq libre">Nota libre</span>' : `<span class="nv-etq">${esc(x.modulo)} · Clase ${x.num}</span>`;
  const titulo = (x) => esc(x.libre ? x.titulo : x.clase);
  window.NV = { esc, ic, NOTAS, MODULOS, chips, filtrar, etiqueta, titulo, primera };
})();

// Partes comunes de las maquetas: menú lateral (alumno y Panel), cabecera, tema, plan, popup de subir de plan y franja de impago.
// En la URL: ?tema=oscuro, ?plan=completo, ?popup=1 (abre el popup), ?impago=1 (franja roja) y ?captura=1 (sin animaciones ni controles).
const URLP = new URLSearchParams(location.search);
const raiz = document.documentElement;
raiz.dataset.tema = URLP.get('tema') === 'oscuro' ? 'oscuro' : 'claro';
raiz.dataset.plan = URLP.get('plan') === 'completo' ? 'completo' : 'club';
const esClub = () => raiz.dataset.plan === 'club';
// Miles con punto también en cifras de 4 dígitos (toLocaleString('es-ES') no agrupa 1420)
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
window.fmt = fmt;

// Iconos de línea (trazados de Lucide, como el Icon.tsx de la demo)
const I = {
  inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  classroom: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  sistemas: '<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  comunidad: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  ranking: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  notas: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  maestro: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
  simulador: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  biblioteca: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  resumen: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
  solicitudes: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  alumnos: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  contenido: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  entregables: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  anuncios: '<path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  directos: '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  ia: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
  equipo: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 12 0v1"/><path d="M19 8v6M22 11h-6"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  izq: '<path d="m15 18-6-6 6-6"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  candado: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  codigo: '<path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/>',
};
const icono = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
window.icono = icono;

// Las 10 secciones de la Biblioteca dentro de Programa (§7.20), con las cifras contadas en web/datos.js el 30 oct
const SECCIONES_BIBLIOTECA = [
  ['rutas', 'Rutas', 5], ['clases', 'Clases en vídeo', 4], ['guias', 'Guías PDF', 58], ['rapidas', 'Guías rápidas', 313],
  ['prompts', 'Prompts', 116], ['skills', 'Skills y plugins', 66], ['mcp', 'MCP', 19], ['herramientas', 'Herramientas', 66],
  ['posts', 'De mis posts', 20], ['repos', 'Mapa de repos', 64],
];
window.SECCIONES_BIBLIOTECA = SECCIONES_BIBLIOTECA;

function pintarMenu(activo) {
  // En el Club, lo que es solo del completo lleva 🔒 y abre el popup de subir de plan
  const item = (id, txt, href, soloCompleto) => {
    const bloq = soloCompleto && esClub();
    return `<a class="m-item ${id === activo ? 'activo' : ''}" href="${href}" ${bloq ? `onclick="return abrirPopup('${txt}')"` : ''}>${icono(id)}<span>${txt}</span>${bloq ? '<span class="cand">🔒</span>' : ''}</a>`;
  };
  // Biblioteca: grupo plegable (10 secciones no caben abiertas en una pantalla de portátil); abierto dentro de la Biblioteca
  const enBiblio = activo === 'biblioteca';
  const biblio = `<details class="m-desp" ${enBiblio ? 'open' : ''}>
      <summary class="m-item ${enBiblio ? 'activo' : ''}">${icono('biblioteca')}<span>Biblioteca</span><span class="flecha">${icono('abajo')}</span></summary>
      <div class="m-sub">${SECCIONES_BIBLIOTECA.map(([id, t, n]) => `<a href="biblioteca.html#${id}">${t}<em>${n}</em></a>`).join('')}</div>
    </details>`;
  document.getElementById('menu').innerHTML = `
    <div class="marca"><span class="placa"><img src="assets/logo.png" alt=""></span><span>Código Maestr<b>IA</b></span></div>
    <button class="plegar" aria-label="Plegar el menú" onclick="document.body.classList.toggle('plegado')">${icono('izq')}</button>
    <nav aria-label="Secciones">
      ${item('inicio', 'Inicio', 'inicio.html')}
      ${item('classroom', 'Classroom', 'classroom.html')}
      ${item('calendario', 'Calendario', 'calendario.html', true)}
      ${item('sistemas', 'Sistemas', 'sistemas.html', true)}
      ${item('comunidad', 'Comunidad', '#')}
      ${item('ranking', 'Ranking', 'ranking.html')}
      ${item('notas', 'Mis notas', '#')}
      ${biblio}
      <div class="m-grupo mono">Herramientas IA</div>
      ${item('maestro', 'Maestro', 'maestro.html')}
      ${item('simulador', 'Simulador de ventas', 'simulador.html', true)}
    </nav>
    <div class="avance glass">
      <span class="mono">Tu avance</span>
      <strong>112 de ${esClub() ? 172 : 215} clases completadas</strong>
      <div class="barra"><i style="width:${esClub() ? 65 : 52}%"></i></div>
      <p>Próximo desbloqueo: <b>M14</b> · en 3 días</p>
    </div>`;
}

// Menú del Panel (§8): mismo diseño, otras secciones. El contador sale en Solicitudes.
function pintarMenuPanel(activo) {
  const item = (id, txt, href, n) => `<a class="m-item ${id === activo ? 'activo' : ''}" href="${href}">${icono(id)}<span>${txt}</span>${n ? `<em class="cuenta-menu">${n}</em>` : ''}</a>`;
  document.getElementById('menu').innerHTML = `
    <div class="marca"><span class="placa"><img src="assets/logo.png" alt=""></span><span>Panel · Maestr<b>IA</b></span></div>
    <button class="plegar" aria-label="Plegar el menú" onclick="document.body.classList.toggle('plegado')">${icono('izq')}</button>
    <nav aria-label="Panel">
      ${item('resumen', 'Resumen', 'panel.html')}
      ${item('solicitudes', 'Solicitudes', 'panel-alumnos.html?ver=solicitudes', 3)}
      ${item('alumnos', 'Alumnos', 'panel-alumnos.html')}
      ${item('contenido', 'Contenido', 'panel-contenido.html')}
      ${item('entregables', 'Entregables', 'panel-gestion.html?tab=entregables', 4)}
      <div class="m-grupo mono">Gestión</div>
      ${item('anuncios', 'Anuncios', 'panel-gestion.html?tab=anuncios')}
      ${item('directos', 'Directos', 'panel-gestion.html?tab=directos')}
      ${item('ia', 'IA', 'panel-gestion.html?tab=ia')}
      ${item('simulador', 'Simulador', 'panel-gestion.html?tab=simulador')}
      ${item('sistemas', 'Sistemas', 'panel-gestion.html?tab=sistemas')}
      ${item('equipo', 'Equipo', 'panel-gestion.html?tab=equipo')}
      ${item('ajustes', 'Ajustes', 'panel-gestion.html?tab=ajustes')}
    </nav>
    <a class="avance glass" href="inicio.html"><span class="mono">Volver</span><strong>← A la plataforma</strong><p>Ver como alumno · Simular semana</p></a>`;
}

function pintarCabecera() {
  const oscuro = raiz.dataset.tema === 'oscuro';
  document.getElementById('cab').innerHTML = `
    <button class="redondo abrir-menu" aria-label="Abrir el menú" onclick="document.body.classList.add('menu-abierto')">${icono('menu')}</button>
    <div class="marca"><span class="placa"><img src="assets/logo.png" alt=""></span><span>Código Maestr<b>IA</b></span></div>
    <div class="buscar">${icono('buscar')}<span>Buscar clases, recursos y sistemas</span><kbd>/</kbd></div>
    <span class="sp"></span>
    <button class="redondo lupa" aria-label="Buscar">${icono('buscar')}</button>
    <button class="redondo" aria-label="Notificaciones">${icono('campana')}<span class="aviso"></span></button>
    <button class="redondo" aria-label="Cambiar a modo ${oscuro ? 'claro' : 'oscuro'}" onclick="cambiar('tema')">${icono(oscuro ? 'sol' : 'luna')}</button>
    <a class="avatar" title="Ana" href="perfil.html">A</a>`;
}

// Popup de subir de plan (§7.17), copiado de la maqueta beta: pieza 1280×720 arriba y 2 botones. En móvil, hoja desde abajo.
function abrirPopup(que) {
  document.getElementById('popup')?.remove();
  const extra = (ic, t, s) => `<div class="extra">${icono(ic)}<span>${t}<small>${s}</small></span></div>`;
  const d = document.createElement('div');
  d.id = 'popup';
  d.className = 'velo-pop';
  d.innerHTML = `<div class="pop" role="dialog" aria-modal="true" aria-labelledby="pop-titulo">
      <button class="cerrar" aria-label="Cerrar">✕</button>
      <div class="pieza">
        <div>
          <div class="mono">Programa completo</div>
          <h2>No veas 1.000 horas: <b>dale 1.000 horas a la IA</b></h2>
          <p>Todo lo que necesitas para vender Sistemas IA en USA, con directos, revisión y los 9 Sistemas.</p>
        </div>
        <div class="extras">
          ${extra('candado', 'Todos los episodios', 'Sin candados en ningún módulo')}
          ${extra('codigo', 'Los 9 Sistemas', 'Repos privados de GitHub con su guía')}
          ${extra('directos', 'Directos L · X · V', '7 PM, hora de Nueva York')}
          ${extra('entregables', 'Entregables revisados', 'Feedback del equipo')}
        </div>
        <div class="firma"><span class="placa"><img src="assets/logo.png" alt=""></span>Código Maestria</div>
      </div>
      <div class="pop-texto">
        <h3 id="pop-titulo"><b>${que || 'Esto'}</b> está en el programa completo</h3>
        <p>Tu progreso se mantiene. Al pasar, se cancela tu Club y se te descuenta lo que pagaste del último mes.</p>
      </div>
      <div class="pop-botones">
        <a class="btn prin" href="planes.html">Pasar al programa completo →</a>
        <a class="btn sec" href="#">${icono('calendario')} Agendar llamada</a>
      </div>
      <p class="pop-nota">Pago seguro con Stripe</p>
    </div>`;
  const cerrar = () => { d.remove(); document.body.classList.remove('con-popup'); };
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.cerrar')) cerrar(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); }, { once: true });
  document.body.appendChild(d);
  document.body.classList.add('con-popup');
  return false;
}
window.abrirPopup = abrirPopup;

// Franja de impago (§7.1): ve todo, con el aviso arriba
function pintarImpago() {
  const f = document.createElement('a');
  f.className = 'franja-impago';
  f.href = '#';
  f.innerHTML = '<b>Tu pago falló.</b> Actualízalo hoy para no perder el acceso →';
  document.querySelector('.pagina')?.prepend(f);
}

// Controles de la maqueta: cambian tema y plan conservando la URL (no son parte del producto)
function cambiar(que) {
  if (que === 'tema') URLP.set('tema', raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro');
  if (que === 'club' || que === 'completo') URLP.set('plan', que);
  location.search = URLP.toString();
}
window.cambiar = cambiar;

function pintarControles(conPlan) {
  const d = document.createElement('div');
  d.className = 'ctrl-maqueta';
  d.innerHTML = `<span style="padding:6px 6px 6px 10px;opacity:.7">Maqueta</span>
    ${conPlan ? `<button aria-pressed="${esClub()}" onclick="cambiar('club')">Club</button>
    <button aria-pressed="${!esClub()}" onclick="cambiar('completo')">Completo</button>` : ''}
    <button onclick="cambiar('tema')">${raiz.dataset.tema === 'oscuro' ? '☀️ Claro' : '🌙 Oscuro'}</button>`;
  if (!URLP.has('captura')) document.body.appendChild(d);
}

// opciones: { panel: true } para el menú del Panel; { sinMenu: true } para las páginas públicas (login, planes)
function iniciar(activo, opciones = {}) {
  if (URLP.has('captura')) raiz.classList.add('sin-animar');
  if (!opciones.sinMenu) {
    if (opciones.panel) pintarMenuPanel(activo); else pintarMenu(activo);
    pintarCabecera();
  }
  pintarControles(!opciones.panel && !opciones.sinMenu);
  document.querySelectorAll('[data-solo="club"]').forEach((e) => (e.hidden = !esClub()));
  document.querySelectorAll('[data-solo="completo"]').forEach((e) => (e.hidden = esClub()));
  document.querySelector('.velo-menu')?.addEventListener('click', () => document.body.classList.remove('menu-abierto'));
  if (URLP.has('impago')) pintarImpago();
  if (URLP.has('popup')) abrirPopup(URLP.get('popup') === '1' ? 'El episodio 17' : URLP.get('popup'));
}
window.iniciar = iniciar;
window.esClub = esClub;

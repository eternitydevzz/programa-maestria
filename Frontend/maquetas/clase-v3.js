// Piezas de la clase v3 (28 nov, Fase 6). Jose eligió la propuesta B «Estudio» (clase-v3b.html); A «Cine» y C «Curso»
// se borraron. El contenido y su aspecto salen de aquí; la disposición, del .html. Datos reales: clase-v3-datos.js.
(function () {
  const C = window.CLASE;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const ICO = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    der: '<path d="m9 18 6-6-6-6"/>', izq: '<path d="m15 18-6-6 6-6"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    examen: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    estrella: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    cerrar: '<path d="M18 6 6 18M6 6l12 12"/>', abajo: '<path d="m6 9 6 6 6-6"/>',
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;

  const actual = C.clases.find((x) => x.num === C.actual);
  const i = C.clases.indexOf(actual);
  const anterior = C.clases[i - 1] || null;
  const siguiente = C.clases[i + 1] || null;
  const total = C.clases.length;
  const hechas = C.hechas.length;
  const pct = Math.round((hechas / total) * 100);
  const minutos = C.clases.reduce((n, x) => n + (x.min || 0), 0);
  const duracion = minutos >= 60 ? `${Math.floor(minutos / 60)} h ${minutos % 60} min` : `${minutos} min`;
  const k = C.contenido;

  const ruta = () => `<p class="v3-ruta"><a href="#">Classroom</a>${ic('der')}<a href="#">${esc(C.modulo.titulo)}</a>${ic('der')}<b>Clase ${actual.num} de ${String(total).padStart(2, '0')}</b><span class="v3-ruta-min">· ${actual.min} min</span></p>`;
  const titulo = () => `<h1 class="v3-h1">${esc(actual.titulo)}</h1>`;
  const activo = () => `<p class="v3-activo">${ic('estrella')}<span><b>Te llevas:</b> ${esc(actual.activo)}</span></p>`;

  const video = () => `<div class="v3-video">
    <img src="${esc(C.modulo.portada)}" alt="">
    <button type="button" class="v3-play" aria-label="Reproducir la clase">${ic('play')}</button>
    <span class="v3-video-min">${actual.min}:00</span>
  </div>`;

  const acciones = ({ conNav = true } = {}) => `<div class="v3-acciones">
    <button type="button" class="v3-marcar" aria-pressed="false"><i>${ic('check')}</i><span>Marcar completada</span></button>
    <button type="button" class="v3-copiar">${ic('copiar')}<span>Copiar para Claude</span></button>
    ${conNav ? `<span class="v3-nav">
    ${anterior ? `<a class="btn sec v3-ant" href="#">${ic('izq')}<span>Anterior</span></a>` : ''}
    ${siguiente ? `<a class="btn prin" href="#">Siguiente clase ${ic('der')}</a>` : ''}</span>` : ''}
  </div>`;

  const anillo = () => `<span class="v3-anillo" style="--p:${pct}%" role="img" aria-label="${pct}% del módulo">${pct}%</span>`;
  const cabLista = () => `<div class="v3-cablista">
    <img src="${esc(C.modulo.portada)}" alt="">
    <span><b>${esc(C.modulo.titulo)}</b><small>${hechas} de ${total} clases · ${duracion}</small></span>
    ${anillo()}
  </div>`;
  const items = () => `<div class="v3-items">
    <div class="v3-grupo mono">${esc(C.modulo.seccion)}</div>
    ${C.clases.map((x) => {
      const hecha = C.hechas.includes(x.num);
      const es = x.num === C.actual;
      return `<a href="#" class="v3-ep${hecha ? ' hecha' : ''}${es ? ' actual' : ''}"${es ? ' aria-current="page"' : ''}>
        <span class="v3-n">${hecha ? ic('check') : x.num}</span><span class="v3-t">${esc(x.titulo)}</span><small>${x.min} min</small></a>`;
    }).join('')}
    <a href="#" class="v3-ep examen"><span class="v3-n">${ic('examen')}</span><span class="v3-t">Examen del módulo<small>Sin hacer · 10 preguntas</small></span></a>
  </div>`;
  const lista = () => cabLista() + items();

  const pasos = () => `<ol class="v3-pasos">${k.checklist.map((p, j) => `<li><button type="button" aria-pressed="${j < 2}"><i>${ic('check')}</i><span>${esc(p)}</span></button></li>`).join('')}</ol>`;
  // Escalera numerada en rejilla (sin flechas: al partirse en filas quedaban colgando al final de cada una)
  const diagrama = () => `<ol class="v3-diagrama">${k.diagrama.nodos.map((n) => `<li class="nodo ${n.tipo}"><b>${esc(n.titulo)}</b><small>${esc(n.detalle)}</small></li>`).join('')}</ol>`;
  const bloques = {
    resumen: { etq: 'Resumen', n: `${k.checklist.length} pasos`, html: () => `<span class="mono">En corto</span>
      ${k.resumen.split('\n\n').map((p) => `<p class="v3-lectura">${esc(p)}</p>`).join('')}
      <h3 class="v3-h3">Pasos de esta clase</h3>${pasos()}<h3 class="v3-h3">Cómo encaja</h3>${diagrama()}` },
    prompts: { etq: 'Prompts', n: String(k.prompts.length), html: () => `<span class="mono">Prompts de la clase</span>
      ${k.prompts.map((p) => `<div class="v3-prompt"><div class="v3-prompt-cab"><b>${esc(p.titulo)}</b><button type="button" class="btn sec peque v3-copia">${ic('copiar')} Copiar</button></div><pre>${esc(p.texto)}</pre></div>`).join('')}` },
    tarea: { etq: 'Tu tarea', n: '', html: () => `<span class="mono">Activo que te llevas</span>
      <div class="v3-activo-card"><i>${ic('estrella')}</i><span><small class="mono">Activo</small><b>${esc(actual.activo)}</b></span></div>
      <p class="v3-lectura">${esc(k.tu_tarea)}</p>
      <textarea class="v3-campo" rows="4" placeholder="Tu entregable: escribe aquí o pega un enlace (https://…)"></textarea>
      <div class="v3-enviar"><button type="button" class="btn prin">Enviar entregable →</button><small>El equipo lo revisa y te deja el feedback aquí. +20 puntos al enviarlo, +30 si se aprueba.</small></div>` },
    transcripcion: { etq: 'Transcripción', n: '', html: () => `<span class="mono">Transcripción</span>
      <p class="v3-lectura v3-trans">${esc(k.transcripcion)}</p>
      <button type="button" class="btn sec">Ver la transcripción entera (${Math.round(k.transcripcionTotal / 1000)}.000 caracteres)</button>` },
    notas: { etq: 'Mis notas', n: '', html: () => `<span class="mono">Mis notas</span>
      <textarea class="v3-campo" rows="6" placeholder="Escribe aquí lo que quieras recordar de esta clase. Se guarda solo."></textarea>` },
  };
  const ORDEN = ['resumen', 'prompts', 'tarea', 'transcripcion', 'notas'];

  // Pestañas accesibles (flechas izquierda/derecha); extra = pestañas propias de una maqueta, p. ej. la lista en «Cine»
  function pestanas(prefijo, extra = []) {
    const todas = [...ORDEN.map((id) => ({ id, ...bloques[id] })), ...extra];
    return `<div class="v3-tabs" role="tablist" aria-label="Contenido de la clase">${todas.map((t, j) => `<button type="button" role="tab" id="${prefijo}-t-${t.id}" aria-controls="${prefijo}-p-${t.id}" aria-selected="${j === 0}" tabindex="${j === 0 ? 0 : -1}">${t.etq}${t.n ? `<span>${t.n}</span>` : ''}</button>`).join('')}</div>
      ${todas.map((t, j) => `<section class="v3-panel" role="tabpanel" id="${prefijo}-p-${t.id}" aria-labelledby="${prefijo}-t-${t.id}"${j ? ' hidden' : ''}>${t.html()}</section>`).join('')}`;
  }
  function activarPestanas(raiz) {
    const tabs = [...raiz.querySelectorAll('[role=tab]')];
    const elegir = (t) => {
      tabs.forEach((x) => { const si = x === t; x.setAttribute('aria-selected', si); x.tabIndex = si ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !si; });
      t.focus({ preventScroll: true });
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    tabs.forEach((t, j) => {
      t.addEventListener('click', () => elegir(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') elegir(tabs[(j + 1) % tabs.length]);
        if (e.key === 'ArrowLeft') elegir(tabs[(j - 1 + tabs.length) % tabs.length]);
      });
    });
  }
  function activarComun() {
    document.querySelectorAll('.v3-marcar').forEach((b) => b.addEventListener('click', () => {
      const si = b.getAttribute('aria-pressed') !== 'true';
      document.querySelectorAll('.v3-marcar').forEach((x) => { x.setAttribute('aria-pressed', si); x.querySelector('span').textContent = si ? 'Completada' : 'Marcar completada'; });
    }));
    document.querySelectorAll('.v3-copiar, .v3-copia').forEach((b) => b.addEventListener('click', () => {
      const span = b.querySelector('span'); const antes = span ? span.textContent : null;
      if (span) span.textContent = 'Copiado'; b.classList.add('ok');
      setTimeout(() => { if (span) span.textContent = antes; b.classList.remove('ok'); }, 1500);
    }));
    document.querySelectorAll('.v3-pasos button').forEach((b) => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
    document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
  }
  const barraMovil = () => `<div class="v3-barra-movil">${anterior ? `<a class="btn sec" href="#">${ic('izq')} Anterior</a>` : '<span></span>'}${siguiente ? `<a class="btn prin" href="#">Siguiente ${ic('der')}</a>` : ''}</div>`;
  const siguienteCard = () => siguiente ? `<a href="#" class="v3-siguiente"><span class="mono">Siguiente · ${siguiente.min} min</span><b>${esc(siguiente.titulo)}</b><i>${ic('der')}</i></a>` : '';

  window.V3 = { C, ic, esc, ruta, titulo, activo, video, acciones, anillo, cabLista, items, lista, bloques, ORDEN, pestanas, activarPestanas, activarComun, barraMovil, siguienteCard, actual, total, hechas, pct, duracion };
})();

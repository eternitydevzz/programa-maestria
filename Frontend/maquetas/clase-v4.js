// Piezas nuevas de la clase v4 (2 dic, mejora 1), encima de clase-v3.js (mismos datos reales: M02 · Claude Code, clase 04).
(function () {
  const v = window.V3;
  const i = v.C.clases.indexOf(v.actual);
  const ant = v.C.clases[i - 1], sig = v.C.clases[i + 1];
  // Botón que abre la hoja con las clases del módulo
  const verClases = () => `<button type="button" class="v4-ver-clases" data-abre-hoja>
    ${v.anillo()}<span><b>Clase ${v.actual.num} de ${String(v.total).padStart(2, '0')}</b><small>${v.esc(v.C.modulo.titulo)} · ${v.hechas} hechas</small></span>
    <span class="ir">Ver las clases ${v.ic('abajo')}</span></button>`;
  const hoja = () => `<dialog class="v4-hoja" id="v4-hoja" aria-label="Clases del módulo">
    <div class="v4-hoja-cab">${v.cabLista()}<button type="button" class="v4-cerrar" aria-label="Cerrar" data-cierra-hoja>${v.ic('cerrar')}</button></div>
    ${v.items()}</dialog>`;
  const barra = () => `<div class="v4-barra">
    ${ant ? `<a class="btn sec v4-ant" href="#" aria-label="Clase anterior">${v.ic('izq')}</a>` : '<span></span>'}
    <button type="button" class="v3-marcar v4-corto" aria-pressed="false"><i>${v.ic('check')}</i><span>Completar</span></button>
    ${sig ? `<a class="btn prin" href="#">Siguiente ${v.ic('der')}</a>` : ''}</div>`;
  function activarHoja() {
    const d = document.getElementById('v4-hoja');
    document.querySelectorAll('[data-abre-hoja]').forEach((b) => b.addEventListener('click', () => {
      d.showModal();
      const caja = d.querySelector('.v3-items'), act = d.querySelector('.v3-ep.actual');
      caja.scrollTop = act.offsetTop - caja.offsetTop - caja.clientHeight / 2 + act.offsetHeight / 2;
    }));
    d.querySelector('[data-cierra-hoja]').addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // clic fuera = cerrar
    // Llamar después de V3.activarComun: en la barra el texto va corto («Completar» / «Hecha») para caber a 390 px
    document.querySelectorAll('.v3-marcar').forEach((b) => b.addEventListener('click', () => document.querySelectorAll('.v4-corto span').forEach((s) => { s.textContent = b.getAttribute('aria-pressed') === 'true' ? 'Hecha' : 'Completar'; })));
  }
  window.V4 = { verClases, hoja, barra, activarHoja };
})();

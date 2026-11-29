// Pantallas de acceso del login v2 (28 nov, Fase 7). Jose eligió la propuesta B «Cristal claro» (acceso-v2b.html);
// A «Pantalla partida» y C «Escenario» se borraron. Jose: solo cambia lo visual; los títulos, etiquetas, botones y errores son los de HOY
// (src/components/acceso/Formularios.tsx y el titulo/texto de cada page.tsx). Sin cifras. ?pantalla= elige cuál se ve.
(function () {
  const ICO = {
    der: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    clase: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    nivel: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    sistemas: '<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
  const campo = (etq, attrs = '', extra = '') => `<label class="av2-campo"><span>${etq}</span>${extra || `<input ${attrs}>`}</label>`;
  const clave = (etq, auto) => campo(etq, '', `<div class="av2-clave"><input type="password" autocomplete="${auto}"><button type="button" class="av2-ver">Ver</button></div>`);
  const boton = (txt) => `<button type="button" class="btn prin av2-boton">${txt} ${ic('der')}</button>`;
  const enlaces = (...a) => `<div class="av2-enlaces">${a.join('')}</div>`;
  const error = (txt) => `<p class="av2-error" role="alert">${txt}</p>`;

  const PANTALLAS = {
    login: { etq: 'Entrar', titulo: 'Entra en Código Maestria', texto: 'Tus clases, tu nivel y tus Sistemas, donde los dejaste.', cuerpo: () =>
      campo('Email', 'type="email" placeholder="tu@email.com" autocomplete="username"') + clave('Contraseña', 'current-password') +
      boton('Entrar') + enlaces('<a href="#">¿Olvidaste tu contraseña?</a>', '<a href="#">Solicitar acceso</a>') },
    solicitar: { etq: 'Solicitar', titulo: 'Solicita tu acceso', texto: 'Te enviamos un código para comprobar tu email.', cuerpo: () =>
      campo('Nombre y apellido', 'autocomplete="name"') + campo('Email', 'type="email" placeholder="tu@email.com"') +
      campo('WhatsApp <small>(opcional)</small>', 'type="tel" placeholder="+34 600 000 000"') +
      boton('Solicitar acceso') + enlaces('<a href="#">Ya tengo cuenta</a>', '<a href="#">Ver los planes</a>') },
    codigo: { etq: 'Código', titulo: 'Solicita tu acceso', texto: 'Te enviamos un código para comprobar tu email.', cuerpo: () =>
      `<p class="av2-nota">Escribe el código de 6 cifras que te enviamos a <b>ana@ejemplo.com</b>. Caduca en 15 minutos.</p>` +
      campo('Código', 'inputmode="numeric" maxlength="6" placeholder="000000" class="av2-codigo"') +
      boton('Comprobar código') + enlaces('<button type="button" class="av2-enlace">Reenviar el código</button>') },
    recibida: { etq: 'Recibida', titulo: 'Solicita tu acceso', texto: 'Te enviamos un código para comprobar tu email.', cuerpo: () =>
      `<div class="av2-ok" role="status"><span class="av2-ok-icono">${ic('check')}</span><strong>Recibimos tu solicitud</strong><p>Te escribimos al email cuando esté aprobada.</p></div>` },
    crear: { etq: 'Crear clave', titulo: 'Hola, Ana. Crea tu contraseña', texto: 'La usarás para entrar desde cualquier dispositivo.', cuerpo: () =>
      clave('Contraseña nueva (mínimo 10 caracteres)', 'new-password') + clave('Repítela', 'new-password') + boton('Crear contraseña y entrar') },
    recuperar: { etq: 'Recuperar', titulo: 'Recupera tu contraseña', texto: 'Te enviamos un enlace para crear una nueva.', cuerpo: () =>
      campo('Email', 'type="email" placeholder="tu@email.com"') + boton('Enviar el enlace') + enlaces('<a href="#">← Volver a entrar</a>') },
    error: { etq: 'Con error', titulo: 'Entra en Código Maestria', texto: 'Tus clases, tu nivel y tus Sistemas, donde los dejaste.', cuerpo: () =>
      campo('Email', 'type="email" value="ana@ejemplo.com"') + clave('Contraseña', 'current-password') +
      error('Email o contraseña incorrectos.') + boton('Entrar') + enlaces('<a href="#">¿Olvidaste tu contraseña?</a>', '<a href="#">Solicitar acceso</a>') },
  };
  const URLP = new URLSearchParams(location.search);
  const actual = PANTALLAS[URLP.get('pantalla')] ? URLP.get('pantalla') : 'login';

  const logo = (claro) => `<div class="av2-logo${claro ? ' claro' : ''}"><span class="av2-placa"><img src="assets/logo.png" alt=""></span><span>Código Maestr<b>IA</b></span></div>`;
  const tarjeta = (p = actual) => { const s = PANTALLAS[p]; return `<h1 class="av2-h1">${s.titulo}</h1><p class="av2-sub">${s.texto}</p><form class="av2-form" onsubmit="return false">${s.cuerpo()}</form>`; };
  const legal = () => `<p class="av2-legal"><a href="#">Términos</a> · <a href="#">Privacidad</a></p>`;

  // Selector de pantalla de la maqueta (no sale en las capturas)
  function selector() {
    if (URLP.has('captura')) return;
    const d = document.createElement('nav');
    d.className = 'av2-selector';
    d.setAttribute('aria-label', 'Pantalla de la maqueta');
    d.innerHTML = Object.entries(PANTALLAS).map(([k, s]) => `<a href="?${new URLSearchParams({ ...Object.fromEntries(URLP), pantalla: k })}" ${k === actual ? 'aria-current="page"' : ''}>${s.etq}</a>`).join('');
    document.body.appendChild(d);
  }
  function activar() {
    document.querySelectorAll('.av2-ver').forEach((b) => b.addEventListener('click', () => {
      const i = b.previousElementSibling; const ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.textContent = ver ? 'Ocultar' : 'Ver';
    }));
    document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
  }
  window.AV2 = { PANTALLAS, actual, logo, tarjeta, legal, selector, activar, ic };
})();

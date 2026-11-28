// Menú plegado a 72 px (preferencia en localStorage «cm-menu», como la Biblioteca). El servidor no la conoce: pintaba
// el menú abierto y se encogía con animación al cargar, estrujando «Tu avance» (visto el 28 nov). Igual que el tema
// (SCRIPT_TEMA en app/layout.tsx), un script en el <head> marca <html class="menu-plegado"> antes de pintar; shell.css
// pliega el menú con esa clase o con .plegado (la que pone React después).
export const CLASE_MENU_PLEGADO = "menu-plegado";

export const SCRIPT_MENU = `try{if(localStorage.getItem("cm-menu")==="plegado")document.documentElement.classList.add("${CLASE_MENU_PLEGADO}")}catch(e){}`;

// Al pulsar «Plegar el menú»: la clase del <html> sigue a la preferencia (si no, quedaría plegado al abrirlo)
export function marcarMenuPlegado(plegado: boolean, doc: Document = document): void {
  doc.documentElement.classList.toggle(CLASE_MENU_PLEGADO, plegado);
}

// Plantillas de los emails (plan principal §5.7): base con la marca y CSS en línea para Gmail, Outlook y Apple Mail.
// Español neutro, tuteo, «IA», sin cursiva. Los textos se editan en Panel → Ajustes → Emails (Fase 5): asunto, título,
// texto y botón; el enlace del botón y los bloques propios (el código, el feedback…) se quedan. Ver componer().
import "server-only";
import { CID_LOGO } from "./logo";

export type Email = { asunto: string; html: string; texto: string };
// Lo que se edita en Ajustes. {nombre} y el resto de datos del email se sustituyen al enviar
export type Textos = { asunto?: string; titulo?: string; texto?: string; boton?: string };

// Textos editados del email que se está componiendo (componer() los pone y los quita en la misma llamada, síncrona)
let editado: Textos | null = null;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// El logo va incrustado en el email (cid:, lo adjunta cuerpoResend) y no enlazado (Cristian, 1 nov): Resend avisa de que
// una imagen de otro dominio puede parecer sospechosa a Gmail, y academy está protegida hasta C4.
function base(_sitio: string, tituloPorDefecto: string, parrafosPorDefecto: string[], botonPorDefecto?: { texto: string; url: string }, extra = ""): string {
  const titulo = editado?.titulo ? esc(editado.titulo) : tituloPorDefecto;
  const parrafos = editado?.texto ? editado.texto.split(/\n\s*\n/).map((p) => esc(p.trim()).replace(/\r?\n/g, "<br>")).filter(Boolean) : parrafosPorDefecto;
  const boton = botonPorDefecto && editado?.boton ? { ...botonPorDefecto, texto: editado.boton } : botonPorDefecto;
  const cuerpo = parrafos.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2a3a53">${p}</p>`).join("");
  const btn = boton
    ? `<a href="${esc(boton.url)}" style="display:inline-block;background:#0070f8;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 22px;border-radius:999px">${esc(boton.texto)} →</a>`
    : "";
  return `<!doctype html><html lang="es"><body style="margin:0;background:#eef3fb;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fb;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px;border:1px solid #d6e2f3">
<tr><td style="padding:28px 28px 8px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="background:#ffffff;border-radius:9px;padding:3px;border:1px solid #d6e2f3"><img src="cid:${CID_LOGO}" width="24" height="24" alt="" style="display:block"></td>
    <td style="padding-left:10px;font-weight:700;font-size:15px;color:#0b1a33">Código Maestr<span style="color:#0062d6">IA</span></td>
  </tr></table>
</td></tr>
<tr><td style="padding:16px 28px 26px">
  <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#0b1a33">${titulo}</h1>
  ${cuerpo}${extra}${btn}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e3ebf6;font-size:12px;color:#55667f">Código Maestria</td></tr>
</table></td></tr></table></body></html>`;
}

// 19 · Código de verificación (al momento)
export function email19(sitio: string, d: { nombre: string; codigo: string }): Email {
  const caja = `<p style="margin:6px 0 18px;font:700 32px/1 'JetBrains Mono',Consolas,monospace;letter-spacing:.3em;color:#0b1a33;background:#eef3fb;border-radius:14px;padding:16px;text-align:center">${esc(d.codigo)}</p>`;
  return {
    asunto: `${d.codigo} es tu código de Código Maestria`,
    html: base(sitio, `Hola, ${esc(d.nombre)}: este es tu código`, ["Escríbelo en la página para terminar tu solicitud de acceso. Caduca en 15 minutos."], undefined,
      caja + `<p style="margin:0;font-size:13px;color:#55667f">Si no lo pediste tú, ignora este email.</p>`),
    texto: `Hola, ${d.nombre}. Tu código es ${d.codigo}. Caduca en 15 minutos. Si no lo pediste tú, ignora este email.`,
  };
}

// 24 · Ya tienes cuenta: pidió acceso con un email que ya tiene cuenta (la pantalla no lo dice; Cristian, 1 nov)
export function email24(sitio: string, d: { nombre: string }): Email {
  const recuperar = `¿No recuerdas la contraseña? <a href="${esc(`${sitio}/recuperar`)}" style="color:#0062d6">Crea una nueva aquí</a>. Si no pediste acceso tú, ignora este email.`;
  return {
    asunto: "Ya tienes cuenta en Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}: ya tienes cuenta`,
      ["Has pedido acceso con este email, pero ya tienes una cuenta en Código Maestria. No hace falta que esperes: entra con tu email y tu contraseña.", recuperar],
      { texto: "Entrar", url: `${sitio}/login` }),
    texto: `Hola, ${d.nombre}. Ya tienes una cuenta en Código Maestria con este email. Entra aquí: ${sitio}/login. ¿No recuerdas la contraseña? ${sitio}/recuperar`,
  };
}

// 20 · Solicitud no aprobada
export function email20(sitio: string, d: { nombre: string; motivo?: string | null }): Email {
  const parrafos = [
    "Hemos revisado tu solicitud de acceso a Código Maestria y esta vez no la hemos aprobado.",
    ...(d.motivo ? [`Motivo: ${esc(d.motivo)}`] : []),
    "Si quieres, puedes ver los planes y entrar pagando, o escribirnos para hablarlo.",
  ];
  return {
    asunto: "Tu solicitud de acceso a Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}`, parrafos, { texto: "Ver los planes", url: `${sitio}/planes` }),
    texto: `Hola, ${d.nombre}. Hemos revisado tu solicitud de acceso y esta vez no la hemos aprobado.${d.motivo ? ` Motivo: ${d.motivo}.` : ""} Planes: ${sitio}/planes`,
  };
}

// 21 · Aviso al admin: solicitud nueva verificada
export function email21(sitio: string, d: { nombre: string; email: string }): Email {
  return {
    asunto: `Nueva solicitud de acceso: ${d.nombre}`,
    html: base(sitio, "Nueva solicitud de acceso", [`<b>${esc(d.nombre)}</b> (${esc(d.email)}) ha verificado su email y espera tu aprobación.`],
      { texto: "Ver solicitudes", url: `${sitio}/admin/solicitudes` }),
    texto: `${d.nombre} (${d.email}) ha verificado su email y espera tu aprobación: ${sitio}/admin/solicitudes`,
  };
}

const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "America/New_York" });

// 4 · Tu pago falló (1 día para actualizarlo)
export function email4(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Tu pago de Código Maestria no se ha podido cobrar",
    html: base(sitio, `Hola, ${esc(d.nombre)}: tu pago falló`, ["No hemos podido cobrar tu pago. Tienes <b>1 día</b> para actualizar tu tarjeta; si no, tu acceso se pausa. Tu progreso se guarda."],
      { texto: "Actualizar mi pago", url: `${sitio}/perfil#plan` }),
    texto: `Hola, ${d.nombre}. No hemos podido cobrar tu pago. Tienes 1 día para actualizar tu tarjeta: ${sitio}/perfil#plan`,
  };
}

// 5 · Acceso pausado
export function email5(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Tu acceso a Código Maestria está pausado",
    html: base(sitio, `Hola, ${esc(d.nombre)}: tu acceso está pausado`, ["No hemos podido cobrar tu pago y tu acceso se ha pausado. Tu progreso está guardado: en cuanto pagues, vuelves a entrar."],
      { texto: "Actualizar mi pago", url: `${sitio}/perfil#plan` }),
    texto: `Hola, ${d.nombre}. Tu acceso está pausado por un pago pendiente. Tu progreso está guardado: ${sitio}/perfil#plan`,
  };
}

// 6 · Acceso reactivado
export function email6(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Ya tienes otra vez acceso a Código Maestria",
    html: base(sitio, `¡Listo, ${esc(d.nombre)}!`, ["Hemos recibido tu pago y tu acceso vuelve a estar activo. Sigue donde lo dejaste."], { texto: "Entrar", url: `${sitio}/inicio` }),
    texto: `¡Listo, ${d.nombre}! Tu acceso vuelve a estar activo: ${sitio}/inicio`,
  };
}

// 7 · Bienvenida (primer acceso), un texto para cada plan
export function email7(sitio: string, d: { nombre: string; plan: "membresia" | "completo" }): Email {
  const club = d.plan === "membresia";
  const parrafos = club
    ? ["Ya eres del <b>Club Código Maestria</b>. Desde hoy tienes los primeros módulos abiertos y cada semana se abre uno nuevo.", "Empieza por <b>Primer paso Maestria</b> y pregúntale a Maestro lo que necesites."]
    : ["Ya estás dentro del <b>programa completo</b>: módulos, Sistemas, directos los lunes, miércoles y viernes, y entregables revisados.", "Empieza por <b>Primer paso Maestria</b> y apunta tu usuario de GitHub en Sistemas para recibir los repos."];
  return {
    asunto: "Bienvenido a Código Maestria",
    html: base(sitio, `Bienvenido, ${esc(d.nombre)}, crack`, parrafos, { texto: "Empezar", url: `${sitio}/classroom` }),
    texto: `Bienvenido, ${d.nombre}. ${club ? "Ya eres del Club Código Maestria." : "Ya estás dentro del programa completo."} Empieza aquí: ${sitio}/classroom`,
  };
}

// 8 · Bienvenida al programa completo (sube desde el Club)
export function email8(sitio: string, d: { nombre: string; accesoHasta: string }): Email {
  return {
    asunto: "Ya tienes el programa completo",
    html: base(sitio, `¡Bienvenido al programa completo, ${esc(d.nombre)}!`, [
      "Se ha cancelado tu Club y tu progreso sigue igual. Ya tienes todos los episodios, los Sistemas, los directos y los entregables revisados.",
      `Tu acceso al programa completo dura hasta el <b>${fechaLarga(d.accesoHasta)}</b>.`,
    ], { texto: "Ver mis Sistemas", url: `${sitio}/sistemas` }),
    texto: `¡Bienvenido al programa completo, ${d.nombre}! Tu acceso dura hasta el ${fechaLarga(d.accesoHasta)}.`,
  };
}

// 17 · Cancelaste tu suscripción
export function email17(sitio: string, d: { nombre: string; accesoHasta: string }): Email {
  return {
    asunto: "Has cancelado tu suscripción a Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}`, [`Hemos recibido tu cancelación. Tu acceso sigue hasta el <b>${fechaLarga(d.accesoHasta)}</b> y tu progreso se guarda.`, "Si cambias de idea, puedes reactivarla antes de esa fecha desde tu perfil."],
      { texto: "Gestionar mi suscripción", url: `${sitio}/perfil#plan` }),
    texto: `Hola, ${d.nombre}. Tu acceso sigue hasta el ${fechaLarga(d.accesoHasta)}. Puedes reactivar la suscripción desde tu perfil: ${sitio}/perfil#plan`,
  };
}

// Avisos que no son obligatorios (§5.7): se envían solo con avisos_email (lo mira la base de datos al encolar) y
// llevan el enlace para dejar de recibirlos
const dejarDeRecibir = (sitio: string) =>
  `<p style="margin:0 0 16px;font-size:12px;color:#55667f"><a href="${esc(sitio)}/perfil" style="color:#55667f">Dejar de recibir estos avisos</a></p>`;
const parrafosDe = (texto: string) => esc(texto).replace(/\r?\n/g, "<br>");

// 9 · Módulo nuevo abierto (cron del drip)
export function email9(sitio: string, d: { nombre: string; modulo: string; enlace: string }): Email {
  return {
    asunto: `Se abrió un módulo nuevo: ${d.modulo}`,
    html: base(sitio, `Hola, ${esc(d.nombre)}: tienes un módulo nuevo`, [`Ya puedes ver <b>${esc(d.modulo)}</b>. Sigue a tu ritmo: cada semana se abre uno más.`],
      { texto: "Ver el módulo", url: `${sitio}${d.enlace}` }, dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. Ya puedes ver ${d.modulo}: ${sitio}${d.enlace}`,
  };
}

// 11 · Entregable revisado (aprobado o a corregir, con el feedback)
export function email11(sitio: string, d: { nombre: string; clase: string; aprobado: boolean; feedback: string | null; enlace: string }): Email {
  const titulo = d.aprobado ? `¡Entregable aprobado, ${esc(d.nombre)}!` : `Hola, ${esc(d.nombre)}: tu entregable necesita cambios`;
  const parrafos = [
    d.aprobado ? `El equipo ha aprobado tu entregable de <b>${esc(d.clase)}</b>.` : `El equipo ha revisado tu entregable de <b>${esc(d.clase)}</b> y te pide algunos cambios.`,
    ...(d.feedback ? [`<span style="display:block;padding:12px 14px;border-left:4px solid #0070f8;background:#eef3fb;border-radius:0 12px 12px 0">${parrafosDe(d.feedback)}</span>`] : []),
  ];
  return {
    asunto: d.aprobado ? `Entregable aprobado: ${d.clase}` : `Tu entregable de ${d.clase} necesita cambios`,
    html: base(sitio, titulo, parrafos, { texto: d.aprobado ? "Ver la clase" : "Corregir mi entregable", url: `${sitio}${d.enlace}` }, dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. ${d.aprobado ? "Tu entregable está aprobado" : "Tu entregable necesita cambios"} (${d.clase}).${d.feedback ? ` Feedback: ${d.feedback}` : ""} ${sitio}${d.enlace}`,
  };
}

// 12 · Entregable nuevo (a cada revisor y al admin)
export function email12(sitio: string, d: { nombre: string; alumno: string; clase: string; entregable: string }): Email {
  const url = `${sitio}/admin/entregables?id=${encodeURIComponent(d.entregable)}`;
  return {
    asunto: `Entregable nuevo: ${d.alumno} · ${d.clase}`,
    html: base(sitio, "Entregable nuevo para revisar", [`<b>${esc(d.alumno)}</b> ha enviado su entregable de <b>${esc(d.clase)}</b>.`],
      { texto: "Revisarlo", url }, dejarDeRecibir(sitio)),
    texto: `${d.alumno} ha enviado su entregable de ${d.clase}: ${url}`,
  };
}

// 3 · Invitación al equipo (texto propio, distinto del 1; Cristian 31 oct). El enlace es de un solo uso: no se guarda
export function email3(sitio: string, d: { nombre: string; rol: string; enlace?: string }): Email {
  const url = d.enlace ?? `${sitio}/login`;
  return {
    asunto: "Te han invitado al equipo de Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}: ya eres del equipo`, [`Te damos acceso al panel de Código Maestria como <b>${esc(d.rol)}</b>.`, "Crea tu contraseña con el botón. El enlace caduca en 24 horas y solo sirve una vez."],
      { texto: "Crear mi contraseña", url }),
    texto: `Hola, ${d.nombre}. Te damos acceso al panel de Código Maestria como ${d.rol}. Crea tu contraseña: ${url}`,
  };
}

// 10 · Directo en 1 hora (a quien tiene el completo; la hora, en su zona)
export function email10(sitio: string, d: { nombre: string; titulo: string; hora: string; zona: string }): Email {
  return {
    asunto: `En 1 hora: ${d.titulo}`,
    html: base(sitio, `Hola, ${esc(d.nombre)}: el directo empieza en 1 hora`, [`<b>${esc(d.titulo)}</b> empieza a las <b>${esc(d.hora)}</b> (hora de ${esc(d.zona)}).`, "La sala se abre 10 minutos antes. Al entrar sumas +20 puntos."],
      { texto: "Ir al calendario", url: `${sitio}/calendario` }, dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. ${d.titulo} empieza a las ${d.hora} (hora de ${d.zona}). Entra desde ${sitio}/calendario`,
  };
}

// 13 · Te echamos de menos (7 días sin entrar; una vez por racha)
export function email13(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Te echamos de menos en Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}: ¿seguimos?`, ["Hace una semana que no entras. Tu avance te espera donde lo dejaste: con una clase al día se nota.", "Si te has atascado en algo, pregúntale a Maestro."],
      { texto: "Seguir donde lo dejé", url: `${sitio}/inicio` }, dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. Hace una semana que no entras. Tu avance te espera: ${sitio}/inicio`,
  };
}

// 14 · Tu programa termina pronto (15 y 7 días antes), con las 3 ofertas
export function email14(sitio: string, d: { nombre: string; dias: number; accesoHasta: string; agenda: string }): Email {
  const otros = `<p style="margin:14px 0 16px;font-size:14px;line-height:1.7"><a href="${esc(sitio)}/planes#pagar" style="color:#0062d6;font-weight:700">Renovar el programa completo →</a><br>`
    + `<a href="${esc(d.agenda)}" style="color:#0062d6;font-weight:700">Agendar una llamada →</a></p>`;
  return {
    asunto: `Tu programa completo termina en ${d.dias} días`,
    html: base(sitio, `Hola, ${esc(d.nombre)}: te quedan ${d.dias} días`, [`Tu acceso al programa completo termina el <b>${fechaLarga(d.accesoHasta)}</b>. Tu progreso se guarda.`, "Puedes seguir con todo pasando al Club, renovar el completo otros 6 meses al mismo precio o hablarlo con nosotros."],
      { texto: "Pasar al Club", url: `${sitio}/planes#pagar` }, otros + dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. Tu programa completo termina el ${fechaLarga(d.accesoHasta)}. Pasar al Club: ${sitio}/planes#pagar · Renovar: ${sitio}/planes#pagar · Llamada: ${d.agenda}`,
  };
}

// 15 · Tu programa terminó (obligatorio)
export function email15(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Tu programa completo ha terminado",
    html: base(sitio, `Hola, ${esc(d.nombre)}: tu programa ha terminado`, ["Hoy termina tu acceso al programa completo. Tu progreso, tus notas y tus puntos quedan guardados.", "Si quieres seguir, pasa al Club o renueva el completo y vuelves a entrar donde lo dejaste."],
      { texto: "Ver cómo seguir", url: `${sitio}/planes` }),
    texto: `Hola, ${d.nombre}. Hoy termina tu programa completo. Tu progreso queda guardado. Cómo seguir: ${sitio}/planes`,
  };
}

// 18 · Tu acceso gratis termina pronto (7 días antes)
export function email18(sitio: string, d: { nombre: string; accesoHasta: string }): Email {
  return {
    asunto: "Tu acceso gratis a Código Maestria termina en 7 días",
    html: base(sitio, `Hola, ${esc(d.nombre)}`, [`Tu acceso gratis termina el <b>${fechaLarga(d.accesoHasta)}</b>. Si quieres seguir después, mira los planes.`],
      { texto: "Ver los planes", url: `${sitio}/planes` }, dejarDeRecibir(sitio)),
    texto: `Hola, ${d.nombre}. Tu acceso gratis termina el ${fechaLarga(d.accesoHasta)}. Planes: ${sitio}/planes`,
  };
}

// 23 · Tu acceso gratis terminó (obligatorio)
export function email23(sitio: string, d: { nombre: string }): Email {
  return {
    asunto: "Tu acceso gratis a Código Maestria ha terminado",
    html: base(sitio, `Hola, ${esc(d.nombre)}: tu acceso gratis ha terminado`, ["Tu progreso queda guardado. Si quieres seguir, elige un plan y vuelves a entrar donde lo dejaste."],
      { texto: "Ver los planes", url: `${sitio}/planes` }),
    texto: `Hola, ${d.nombre}. Tu acceso gratis ha terminado; tu progreso queda guardado. Planes: ${sitio}/planes`,
  };
}

// 22 · ¡Subiste de nivel! (lo encola revisar_nivel(), migración 1001, con el nombre, el nivel en su forma y el código)
export function email22(sitio: string, d: { nombre: string; nivel: string; codigo: string }): Email {
  return {
    asunto: `¡Subiste de nivel! Ya eres ${d.nivel}`,
    html: base(sitio, `¡Enhorabuena, ${esc(d.nombre)}! Ya eres ${esc(d.nivel)}`,
      [`Has subido de nivel en Código Maestria, crack. Tu certificado de ${esc(d.nivel)} ya está listo para descargar.`, `Cualquiera puede comprobarlo con su código: <b>${esc(d.codigo)}</b>.`],
      { texto: "Ver mi certificado", url: `${sitio}/perfil#certificados` }),
    texto: `¡Enhorabuena, ${d.nombre}! Ya eres ${d.nivel}. Tu certificado está en ${sitio}/perfil#certificados (código ${d.codigo}).`,
  };
}

// 25 · Tu contrato firmado (pieza 2, 27 nov): copia del contrato que firmó dentro de la app (cláusula 8.3: la recibe
// por correo y la tiene en su perfil). El PDF no va adjunto: se descarga desde el perfil (se genera al descargarlo).
export function email25(sitio: string, d: { nombre: string; programa: string }): Email {
  const url = `${sitio}/perfil#contrato`;
  return {
    asunto: "Tu contrato de Código Maestria",
    html: base(sitio, `Hola, ${esc(d.nombre)}: tu contrato está firmado`,
      [`Has firmado el contrato de Código Maestria ${esc(d.programa)}. Aquí tienes tu copia: descárgala en PDF desde tu perfil cuando quieras, guárdala o imprímela.`,
        "Si prefieres una copia en papel, o retirar tu consentimiento a recibir documentos electrónicos, escríbenos a info@codigomaestria.com."],
      { texto: "Descargar mi contrato", url }),
    texto: `Hola, ${d.nombre}. Has firmado el contrato de Código Maestria ${d.programa}. Descarga tu copia en PDF desde tu perfil: ${url}. Copia en papel o dudas: info@codigomaestria.com`,
  };
}

export const PLANTILLAS = {
  3: email3, 4: email4, 5: email5, 6: email6, 7: email7, 8: email8, 9: email9, 10: email10, 11: email11, 12: email12, 13: email13, 14: email14,
  15: email15, 17: email17, 18: email18, 19: email19, 20: email20, 21: email21, 22: email22, 23: email23, 24: email24, 25: email25,
} as const;
export type TipoEmail = keyof typeof PLANTILLAS;

// {nombre}, {clase}… → el dato del email (los textos editados son texto plano: base() los escapa)
export function sustituir(t: Textos, datos: Record<string, unknown>): Textos {
  const poner = (v?: string) => v?.replace(/\{(\w+)\}/g, (todo, k: string) => (datos[k] === undefined || datos[k] === null ? todo : String(datos[k])));
  return { asunto: poner(t.asunto), titulo: poner(t.titulo), texto: poner(t.texto), boton: poner(t.boton) };
}

const textoPlano = (html: string) =>
  html.replace(/<br>/g, "\n").replace(/<\/p>/g, "\n\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").trim();

// Compone un email con los textos editados en Ajustes (si los hay). Lo usan la cola y la vista previa
export function componer(tipo: TipoEmail, sitio: string, datos: Record<string, unknown>, textos?: Textos | null): Email {
  const t = textos && Object.values(textos).some((v) => v && v.trim()) ? sustituir(textos, datos) : null;
  editado = t;
  try {
    // @ts-expect-error cada plantilla recibe sus propios datos (se guardaron con la forma correcta al encolar)
    const e: Email = PLANTILLAS[tipo](sitio, datos);
    if (!t) return e;
    return { asunto: t.asunto?.trim() || e.asunto, html: e.html, texto: t.titulo || t.texto || t.boton ? textoPlano(e.html) : e.texto };
  } finally {
    editado = null;
  }
}

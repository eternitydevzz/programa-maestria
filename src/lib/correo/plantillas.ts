// Plantillas de los emails (plan principal §5.7): base con la marca y CSS en línea para Gmail, Outlook y Apple Mail.
// Español neutro, tuteo, «IA», sin cursiva. Los textos se podrán editar en Panel → Ajustes → Emails (Fase 5).
import "server-only";

export type Email = { asunto: string; html: string; texto: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function base(sitio: string, titulo: string, parrafos: string[], boton?: { texto: string; url: string }, extra = ""): string {
  const cuerpo = parrafos.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2a3a53">${p}</p>`).join("");
  const btn = boton
    ? `<a href="${esc(boton.url)}" style="display:inline-block;background:#0070f8;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 22px;border-radius:999px">${esc(boton.texto)} →</a>`
    : "";
  return `<!doctype html><html lang="es"><body style="margin:0;background:#eef3fb;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fb;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:22px;border:1px solid #d6e2f3">
<tr><td style="padding:28px 28px 8px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="background:#ffffff;border-radius:9px;padding:3px;border:1px solid #d6e2f3"><img src="${sitio}/marca/logo.png" width="24" height="24" alt="" style="display:block"></td>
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
    ? ["Ya eres del <b>Club Código Maestria</b>. Tienes 6 módulos abiertos desde hoy y cada semana se abre uno nuevo.", "Empieza por <b>Primer paso Maestria</b> y pregúntale a Maestro lo que necesites."]
    : ["Ya estás dentro del <b>programa completo</b>: módulos, Sistemas, directos L · X · V y entregables revisados.", "Empieza por <b>Primer paso Maestria</b> y apunta tu usuario de GitHub en Sistemas para recibir los repos."];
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

export const PLANTILLAS = { 4: email4, 5: email5, 6: email6, 7: email7, 8: email8, 9: email9, 11: email11, 12: email12, 17: email17, 19: email19, 20: email20, 21: email21 } as const;
export type TipoEmail = keyof typeof PLANTILLAS;

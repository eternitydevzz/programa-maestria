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

export const PLANTILLAS = { 19: email19, 20: email20, 21: email21 } as const;
export type TipoEmail = keyof typeof PLANTILLAS;

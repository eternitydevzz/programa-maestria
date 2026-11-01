// Cuerpo del POST a la API de Resend (https://resend.com/docs/api-reference/emails/send-email).
// academy.codigomaestria.com solo envía: sin Reply-To, si un alumno responde, el correo no llega a nadie.
// Con RESEND_REPLY_TO las respuestas van a esa dirección (Cristian, 31 oct: info@eternity.llc).
// Si el HTML usa el logo (cid:), va adjunto como imagen incrustada (content_id; resend.com/docs/dashboard/emails/embed-inline-images).
import { CID_LOGO, LOGO_PNG_BASE64 } from "./logo";

export type CorreoResend = { from: string; replyTo?: string; para: string; asunto: string; html: string; texto: string };

export function cuerpoResend(c: CorreoResend) {
  return {
    from: c.from,
    to: [c.para],
    subject: c.asunto,
    html: c.html,
    text: c.texto,
    ...(c.replyTo ? { reply_to: c.replyTo } : {}),
    ...(c.html.includes(`cid:${CID_LOGO}`)
      ? { attachments: [{ filename: "logo.png", content: LOGO_PNG_BASE64, content_type: "image/png", content_id: CID_LOGO }] }
      : {}),
  };
}

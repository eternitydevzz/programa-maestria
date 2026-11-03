// Fase C · logo de los emails (1 nov): Resend avisa (Insights) de que una imagen fuera del dominio que envía puede
// parecer sospechosa a Gmail. Decisión de Cristian (1 nov): el logo va incrustado en el email (CID) en los que manda la
// app; las plantillas de Supabase solo admiten HTML y enlazan el logo desde academy, ya abierta al público
// (lanzamiento, 2 nov: antes iban al bucket público «marca»).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { cuerpoResend } from "../correo/cuerpo-resend";
import { CID_LOGO, LOGO_PNG_BASE64 } from "../correo/logo";
import { componer } from "../correo/plantillas";

vi.mock("server-only", () => ({}));

describe("logo de los emails", () => {
  it("los emails de la app llevan el logo incrustado (cid:), no una dirección de fuera", () => {
    const html = componer(13, "https://academy.test", { nombre: "Ana" }, null).html;
    expect(html).toContain(`src="cid:${CID_LOGO}"`);
    expect(html).not.toMatch(/src="https?:/);
  });
  it("el logo incrustado es el PNG de public/marca/logo.png", () => {
    expect(LOGO_PNG_BASE64).toBe(readFileSync(join(process.cwd(), "public/marca/logo.png")).toString("base64"));
  });
  it("las plantillas de Supabase llevan el logo desde academy", () => {
    for (const f of ["invitacion.html", "recuperar.html", "cambiar-email.html"]) {
      expect(readFileSync(join(process.cwd(), "supabase/templates", f), "utf8")).toContain('src="https://academy.codigomaestria.com/marca/logo.png"');
    }
  });
});

describe("cuerpoResend con el logo", () => {
  const BASE = { from: "x <a@b.c>", para: "ana@ejemplo.com", asunto: "Hola", texto: "Hola" };
  it("si el HTML usa el logo, lo adjunta como imagen incrustada", () => {
    const c = cuerpoResend({ ...BASE, html: `<img src="cid:${CID_LOGO}">` });
    expect(c.attachments).toEqual([{ filename: "logo.png", content: LOGO_PNG_BASE64, content_type: "image/png", content_id: CID_LOGO }]);
  });
  it("si no lo usa, no adjunta nada", () => {
    expect(cuerpoResend({ ...BASE, html: "<p>Hola</p>" })).not.toHaveProperty("attachments");
  });
});

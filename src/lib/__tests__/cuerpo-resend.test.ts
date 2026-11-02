// Fase C · Resend: el Reply-To solo se manda si está configurado
import { describe, expect, it } from "vitest";
import { cuerpoResend } from "../correo/cuerpo-resend";

const BASE = { from: "Código Maestria <info@academy.codigomaestria.com>", para: "alumno@ejemplo.com", asunto: "Hola", html: "<p>Hola</p>", texto: "Hola" };

describe("cuerpoResend", () => {
  it("con Reply-To lo manda como reply_to", () => {
    expect(cuerpoResend({ ...BASE, replyTo: "info@eternity.llc" })).toEqual({
      from: BASE.from, to: ["alumno@ejemplo.com"], subject: "Hola", html: "<p>Hola</p>", text: "Hola", reply_to: "info@eternity.llc",
    });
  });
  it("sin Reply-To no manda el campo", () => {
    expect(cuerpoResend(BASE)).not.toHaveProperty("reply_to");
  });
});

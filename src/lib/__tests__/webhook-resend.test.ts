// Fase C · Resend: firma del webhook (Svix) y qué eventos marcan un email como «rebota» (Cristian, 1 nov:
// rebote fijo y spam). El ejemplo de firma es el oficial de Svix (docs.svix.com/receiving/verifying-payloads/how-manual).
import { describe, expect, it } from "vitest";
import { asuntoPrueba } from "../correo/prueba";
import { emailsQueRebotan, firmaResendValida } from "../correo/webhook-resend";

const SECRETO = "whsec_plJ3nmyCDGBKInavdOK15jsl";
const CUERPO = '{"event_type":"ping","data":{"success":true}}';
const ID = "msg_loFOjxBNrRLzqYUf";
const TS = "1731705121";
const FIRMA = "v1,rAvfW3dJ/X/qxhsaXPOyyCGmRKsaKWcsNccKXlIktD0=";
const AHORA = Number(TS) * 1000;

describe("firmaResendValida", () => {
  it("acepta el ejemplo oficial de Svix", () => {
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: ID, timestamp: TS, firma: FIRMA, ahora: AHORA })).toBe(true);
  });
  it("acepta la firma buena aunque venga con otras en la lista", () => {
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: ID, timestamp: TS, firma: `v1,otra= ${FIRMA}`, ahora: AHORA })).toBe(true);
  });
  it("rechaza si cambia el cuerpo", () => {
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO + " ", id: ID, timestamp: TS, firma: FIRMA, ahora: AHORA })).toBe(false);
  });
  it("rechaza con otro secreto", () => {
    expect(firmaResendValida({ secreto: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", cuerpo: CUERPO, id: ID, timestamp: TS, firma: FIRMA, ahora: AHORA })).toBe(false);
  });
  it("rechaza un envío de hace más de 5 minutos (repetición)", () => {
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: ID, timestamp: TS, firma: FIRMA, ahora: AHORA + 6 * 60_000 })).toBe(false);
  });
  it("rechaza cabeceras vacías o mal formadas", () => {
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: "", timestamp: TS, firma: FIRMA, ahora: AHORA })).toBe(false);
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: ID, timestamp: "abc", firma: FIRMA, ahora: AHORA })).toBe(false);
    expect(firmaResendValida({ secreto: SECRETO, cuerpo: CUERPO, id: ID, timestamp: TS, firma: "basura", ahora: AHORA })).toBe(false);
  });
});

describe("emailsQueRebotan", () => {
  it("rebote fijo → sus destinatarios, en minúsculas", () => {
    expect(emailsQueRebotan({ type: "email.bounced", data: { to: ["Ana@Ejemplo.com"], bounce: { type: "Permanent" } } })).toEqual(["ana@ejemplo.com"]);
  });
  it("rebote temporal → nada", () => {
    expect(emailsQueRebotan({ type: "email.bounced", data: { to: ["ana@ejemplo.com"], bounce: { type: "Temporary" } } })).toEqual([]);
  });
  it("marcado como spam → sus destinatarios", () => {
    expect(emailsQueRebotan({ type: "email.complained", data: { to: ["ana@ejemplo.com"] } })).toEqual(["ana@ejemplo.com"]);
  });
  it("otros eventos o datos raros → nada", () => {
    expect(emailsQueRebotan({ type: "email.delivered", data: { to: ["ana@ejemplo.com"] } })).toEqual([]);
    expect(emailsQueRebotan({ type: "email.bounced", data: { bounce: { type: "Permanent" } } })).toEqual([]);
    expect(emailsQueRebotan(null)).toEqual([]);
  });
});

describe("asuntoPrueba", () => {
  it("pone [Prueba] delante una sola vez", () => {
    expect(asuntoPrueba("Hola")).toBe("[Prueba] Hola");
    expect(asuntoPrueba("[Prueba] Hola")).toBe("[Prueba] Hola");
  });
});

// Contraseñas filtradas (HaveIBeenPwned activado en Auth, 1 nov): el alumno ve por qué no se guarda su contraseña
import { describe, expect, it } from "vitest";
import { mensajeErrorClave } from "../acceso/mensaje-clave";

describe("mensajeErrorClave", () => {
  it("contraseña débil o filtrada → que elija otra, diciendo por qué", () => {
    expect(mensajeErrorClave({ code: "weak_password", message: "Password is known to be weak and easy to guess" })).toMatch(/filtraci/i);
  });
  it("la misma de antes → distinta de la anterior", () => {
    expect(mensajeErrorClave({ code: "same_password", message: "New password should be different from the old password." })).toBe("Usa una contraseña distinta de la anterior.");
    expect(mensajeErrorClave({ message: "should be different" })).toBe("Usa una contraseña distinta de la anterior.");
  });
  it("cualquier otro error → el genérico", () => {
    expect(mensajeErrorClave({ code: "unexpected_failure", message: "boom" })).toBe("No hemos podido guardar la contraseña. Inténtalo de nuevo.");
  });
});

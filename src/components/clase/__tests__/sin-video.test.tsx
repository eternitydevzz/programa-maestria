// Clase publicada sin vídeo todavía (hallazgo del 27 nov: 173 de 204 clases publicadas no tienen vídeo y la clase
// pintaba un ▶ grande que no hacía nada, como un vídeo roto). Ahora dice claramente que llega pronto y no hay ▶.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SinVideo } from "../SinVideo";

describe("SinVideo", () => {
  it("una clase grabada sin vídeo no enseña un ▶ y dice que el vídeo llega pronto", () => {
    const html = renderToStaticMarkup(<SinVideo tipo="grabada" duracion={12} portada={null} />);
    expect(html).not.toContain('class="play"');
    expect(html).toContain("El vídeo de esta clase llega pronto");
    expect(html).toContain("Clase grabada · 12 min");
  });
  it("un recurso sin archivo dice que el archivo llega pronto", () => {
    const html = renderToStaticMarkup(<SinVideo tipo="recurso" duracion={null} portada={null} />);
    expect(html).toContain("El archivo de este recurso llega pronto");
    expect(html).not.toContain("min");
  });
  it("lo anuncia a los lectores de pantalla", () => {
    expect(renderToStaticMarkup(<SinVideo tipo="grabada" duracion={null} portada={null} />)).toContain('role="status"');
  });
});

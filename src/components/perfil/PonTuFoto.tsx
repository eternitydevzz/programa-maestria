// «Pon tu foto» (Cristian, 4 nov): antes de usar la plataforma, todos ponen su foto (alumnos y equipo). Sale en lugar de
// la página mientras no haya foto; el menú y «Cerrar sesión» siguen ahí. Con la foto guardada, la página se recarga y entra.
import { FotoPerfil } from "@/components/perfil/FotoPerfil";

export function PonTuFoto({ nombre, iniciales }: { nombre: string; iniciales: string }) {
  return (
    <section className="pon-foto pd-vidrio pd-entra" aria-labelledby="pon-foto-titulo">
      <span className="pd-etiqueta">Antes de entrar</span>
      <h1 id="pon-foto-titulo">Pon tu foto, {nombre.split(" ")[0]}</h1>
      <p>Así te reconocen en la Comunidad, en los comentarios y en el Ranking. Solo tarda un momento y luego puedes cambiarla en tu Perfil.</p>
      <FotoPerfil url={null} iniciales={iniciales} recargar />
    </section>
  );
}

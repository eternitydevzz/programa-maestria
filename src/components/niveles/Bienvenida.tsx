// Bienvenida del primer acceso (plan §7.2, maquetas/bienvenida.html): 5 pasos con el ángulo «No veas 1.000 horas,
// dale 1.000 horas a la IA», y en el 3.º «¿Mago o Maga?». Sale a los alumnos con tour_visto = false (también tras
// «Ver la bienvenida otra vez» en el Perfil). La coloca el director en (plataforma)/layout.tsx (D4).
import { tieneAcceso, usuarioActual } from "@/lib/dal";
import { leerBienvenida } from "@/lib/datos/niveles";
import { leerClassroom } from "@/lib/datos/programa";
import { comoSeGanan } from "@/lib/ranking";
import { BienvenidaModal } from "./BienvenidaModal";

export async function Bienvenida() {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  const { vista, tabla, reglas } = await leerBienvenida(yo);
  if (vista) return null;
  const modulos = (await leerClassroom(yo)).filter((m) => !m.esBonus);
  return (
    <BienvenidaModal
      nombre={yo.nombre.split(" ")[0]}
      club={yo.plan === "membresia"}
      tratamiento={yo.tratamiento}
      tabla={tabla}
      ganar={comoSeGanan(reglas, yo.plan === "completo")}
      modulos={modulos.length}
      abiertos={modulos.filter((m) => m.abierto).length}
    />
  );
}

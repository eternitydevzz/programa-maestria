// Contrato del Club v3 (1 dic 2026; mejora 5b). PROVISIONAL, escrito por Claude con las condiciones del Club de la tabla
// «Qué ve cada plan» del plan (47 $/mes o 470 $/año, sin reembolsos, se cancela cuando quiera, dura mientras pague) y
// las decisiones «Impago» y «Cancelación»; lo revisará el abogado. Misma empresa, ley y firma que Grupal y VIP: esas
// cláusulas se toman de grupal.ts para que no se separen. No editar a mano sin subir VERSION_CONTRATO.
import type { Clausula, Seccion } from "../textos";
import { CLAUSULAS_GRUPAL } from "./grupal";

const igual = (num: string): Clausula => {
  const c = CLAUSULAS_GRUPAL.find((x) => x.num === num);
  if (!c) throw new Error(`Falta la cláusula ${num} en grupal.ts`);
  return c;
};

export const TITULO_CLUB = "Contrato de suscripción Club Código Maestria";

export const SECCIONES_CLUB: Seccion[] = [{ num: "1", titulo: "Partes y objeto" }, { num: "2", titulo: "Suscripción y acceso" }, { num: "3", titulo: "Precio y cobros" }, { num: "4", titulo: "Cancelación y reembolsos" }, { num: "5", titulo: "Sin garantía de resultados" }, { num: "6", titulo: "Materiales, confidencialidad y datos" }, { num: "7", titulo: "Responsabilidades" }, { num: "8", titulo: "Reclamaciones y firma" }];

export const CLAUSULAS_CLUB: Clausula[] = [
  igual("1.1"),
  igual("1.2"),
  { num: "1.3", titulo: "Objeto", texto: "La Empresa da acceso, mediante una suscripción, al Club Código Maestria: una plataforma de formación online sobre inteligencia artificial, ventas y negocio. No ofrece empleo, inversión, clientes asignados ni servicios hechos por el equipo para el Alumno. El programa completo (sesiones grupales en directo, Sistemas, Simulador de ventas, revisión de entregables, llamadas individuales y mentores) no está incluido y se contrata aparte." },
  { num: "2.1", titulo: "Duración", texto: "La suscripción empieza en la fecha de activación del Anexo A y se renueva automáticamente cada mes o cada año, según el plan elegido, mientras el Alumno la mantenga y pague. No tiene permanencia mínima." },
  { num: "2.2", titulo: "Incluido", texto: "Acceso a la plataforma y a la comunidad privada; los módulos grabados del Club, que se abren según el calendario publicado en la plataforma (unos desde el primer día y uno nuevo cada semana); la Biblioteca; las notas, el progreso, el buscador y el ranking; y Maestro, el asistente con IA, con el límite de usos diarios publicado en la plataforma. Los episodios y módulos marcados como del programa completo aparecen con candado." },
  { num: "2.3", titulo: "Cambios", texto: "La Empresa puede actualizar contenidos, herramientas y horarios manteniendo prestaciones equivalentes. Un cambio material perjudicial se comunica con antelación razonable y el Alumno puede cancelar antes de que se aplique sin pagar el periodo siguiente." },
  { num: "2.4", titulo: "Soporte", texto: "Comunidad e info@eternity.llc, de lunes a viernes, 9:00 a 19:00, hora de Nueva York, excepto festivos federales de Estados Unidos, con respuesta inicial en dos (2) días hábiles. No incluye atención 24/7, llamadas individuales ni asesoría legal, fiscal o financiera. Las herramientas de terceros se pagan aparte." },
  { num: "3.1", titulo: "Precio", texto: "USD 47 al mes o USD 470 al año, según el plan elegido y que figura en el Anexo A, con los impuestos que legalmente procedan. El precio de las renovaciones es el mismo salvo que la Empresa avise por escrito de un cambio con al menos treinta (30) días de antelación; el Alumno puede cancelar antes de que se aplique." },
  { num: "3.2", titulo: "Cobros automáticos", texto: "Al suscribirse, el Alumno autoriza el cobro automático de cada renovación en el medio de pago que eligió, a través del procesador de pagos de la Empresa. Puede revocar esa autorización cancelando la suscripción, sin perjuicio de sus derechos frente al banco. No se autorizan otros cobros." },
  { num: "3.3", titulo: "Impago", texto: "Si un cobro falla, la Empresa avisa en la plataforma y por correo; al día siguiente el acceso queda pausado. El procesador reintenta el cobro durante siete (7) días: si se paga, el acceso se reactiva; si no, la suscripción se cancela. El progreso del Alumno se conserva. No hay multas ni intereses de demora." },
  { num: "4.1", titulo: "Cancelación", texto: "El Alumno puede cancelar la suscripción en cualquier momento desde su perfil o escribiendo a info@eternity.llc, sin indicar motivo. La cancelación evita los cobros siguientes; el acceso se mantiene hasta el final del periodo ya pagado y después queda pausado, conservando el progreso." },
  { num: "4.2", titulo: "Reembolsos", texto: "No hay reembolsos de los periodos ya pagados, tampoco por falta de uso, salvo cobro duplicado o erróneo, incumplimiento de la Empresa o derecho que la ley no permita excluir. Las devoluciones que procedan se tramitan en diez (10) días hábiles por el mismo medio de pago." },
  { num: "4.3", titulo: "Conducta", texto: "Se prohíben fraude, amenazas, acoso grave y distribución no autorizada de materiales. La Empresa puede suspender de inmediato ante un riesgo grave, explicar los motivos y permitir respuesta; una incidencia subsanable tendrá diez días naturales para corregirse. Una crítica o reclamación legítima no es incumplimiento." },
  { num: "5.1", titulo: "Resultados", texto: "La suscripción da acceso a formación. La Empresa no garantiza ingresos, número de clientes ni recuperación de la inversión, y el Club no incluye la extensión de acompañamiento del programa completo. Los ejemplos de otros alumnos no son promesas." },
  { num: "6.1", titulo: "Licencia", texto: "Los materiales de la Empresa y de sus licenciantes no se transfieren en propiedad. Mientras la suscripción esté activa, el Alumno puede usarlos para aprender y para su negocio propio, sin revender ni reproducir sustancialmente las grabaciones, plantillas o herramientas en una formación competidora. Puede aplicar lo aprendido y crear material original. Los componentes de terceros se rigen por sus propias licencias." },
  { num: "6.2", titulo: "Fin de la suscripción", texto: "Al terminar la suscripción cesa el acceso a la plataforma. No se exige borrar trabajos propios ni lo aprendido. Una infracción material no corregida permite reclamar el cese y los daños demostrados o los remedios legales, sin multa fija automática." },
  igual("6.3"),
  { num: "6.4", titulo: "Imagen", texto: "Nombre, imagen, voz, resultados y mensajes del Alumno no se usan para marketing por firmar este contrato; requieren permiso escrito separado, voluntario y limitado al material aprobado." },
  igual("6.5"),
  igual("7.1"),
  { num: "7.2", titulo: "Límites", texto: "La Empresa presta con diligencia razonable los servicios descritos. Su responsabilidad por daños contractuales se limita a lo pagado por el Alumno en los doce (12) meses anteriores a la reclamación y excluye lucro cesante o daños indirectos de las decisiones del negocio del Alumno. Este límite no se aplica a fraude, dolo, negligencia grave, daños personales ni a los derechos y remedios que la ley no permite limitar, incluidos los de la Ley de Fraude al Consumidor de New Jersey (N.J.S.A. 56:8)." },
  igual("8.1"),
  igual("8.2"),
  igual("8.3"),
];

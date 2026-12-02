// Popups del alumno (mejora 8, contrato C7; Cristian 30 nov y 2 dic). Montado en (plataforma)/layout.tsx después de
// <ModuloDesbloqueado />: nunca 2 popups a la vez, espera a bienvenida, celebración de nivel y módulo nuevo. Cuál toca y
// cuándo: lib/avisos/elegir.ts. El del directo, apagado hasta que el admin lo encienda (engranaje del Calendario).
import { tieneAcceso, usuarioActual, type Perfil } from "@/lib/dal";
import type { TestLista } from "@/lib/acciones/tests";
import { elegirAviso, hoyEn, semanaIso, type Aviso } from "@/lib/avisos/elegir";
import { avisoDirectoEncendido, clasesHechasDesde, leerAvisosVistos, leerModulosNuevos } from "@/lib/datos/avisos";
import { leerProximoDirecto } from "@/lib/datos/directos";
import { leerBienvenida, leerCelebracion } from "@/lib/datos/niveles";
import { leerClassroom } from "@/lib/datos/programa";
import { accesoSeccion } from "@/lib/datos/secciones";
import { leerMisTareas } from "@/lib/datos/tareas";
import { leerSancionPendiente } from "@/lib/datos/sancion";
import { ventana, zonaValida } from "@/lib/directos/horario";
import { modulosNuevosDe } from "@/lib/modulos/celebracion";
import { clienteServidor } from "@/lib/supabase/servidor";
import { moduloActual, porHacer } from "@/lib/tareas/tareas";
import { AvisoModal } from "./AvisoModal";

export async function Avisos(): Promise<React.ReactNode> {
  const yo = await usuarioActual();
  if (!yo || yo.rol !== "alumno" || !tieneAcceso(yo)) return null;
  const aviso = await prepararAviso(yo);
  return aviso ? <AvisoModal aviso={aviso} /> : null;
}

// Fuera del componente: lee los datos y decide (un fallo aquí nunca rompe la página: no sale popup)
async function prepararAviso(yo: Perfil): Promise<Aviso | null> {
  try {
    const [bienvenida, nivel, nuevos, sancion] = await Promise.all([leerBienvenida(yo), leerCelebracion(yo), leerModulosNuevos(), leerSancionPendiente(yo.id)]);
    if (sancion || !bienvenida.vista || nivel || modulosNuevosDe(nuevos.data).length) return null;
    const zona = zonaValida(yo.zona_horaria) ? yo.zona_horaria : "America/New_York";
    const hoy = hoyEn(zona);
    const [vistos, modulos, tests, directoSi, verTareas] = await Promise.all([
      leerAvisosVistos(yo.id), leerClassroom(yo), (await clienteServidor()).rpc("mis_tests"), avisoDirectoEncendido(), accesoSeccion(yo, "tareas"),
    ]);
    const m = moduloActual(modulos);
    const siguiente = m?.siguienteClase ? { titulo: m.siguienteClase.titulo, num: m.siguienteClase.num, modulo: m.titulo, enlace: `/classroom/${m.slug}/${m.siguienteClase.num}` } : null;
    const t = ((tests.data ?? []) as TestLista[]).find((x) => !x.borrador && !x.aprobado);
    const mt = t?.modulo ? modulos.find((x) => x.codigo === t.modulo) : null;
    const test = t ? { titulo: t.titulo, puntos: t.puntos, enlace: mt?.primeraClase ? `/classroom/${mt.slug}/${mt.primeraClase}` : "/classroom" } : null;

    let directo: { id: string; titulo: string; minutos: number } | null = null;
    if (directoSi && (await accesoSeccion(yo, "calendario")) === "ve") {
      const d = await leerProximoDirecto();
      const faltan = d ? Math.round((new Date(d.inicio).getTime() - Date.now()) / 60_000) : 0;
      // de 10 min antes a 15 min después de empezar (más tarde ya no es «empieza ya»)
      if (d && ventana(d.inicio, d.duracion_min) === "abierta" && faltan >= -15) directo = { id: d.id, titulo: d.titulo, minutos: Math.max(0, faltan) };
    }

    // Resumen semanal: clases hechas desde el lunes y qué hacer para ir más rápido (hasta 3 pasos)
    const semana = semanaIso(hoy);
    let semanal: { hechasSemana: number; tareas: number; pasos: { texto: string; enlace: string }[] } | null = null;
    if (!vistos.some((v) => v.tipo === "semanal" && v.clave === semana)) {
      const lunes = new Date(`${hoy}T00:00:00Z`);
      lunes.setUTCDate(lunes.getUTCDate() - ((lunes.getUTCDay() + 6) % 7));
      const [hechasSemana, tareas] = await Promise.all([
        clasesHechasDesde(yo.id, lunes.toISOString()),
        verTareas === "ve" ? leerMisTareas(yo).then(porHacer).catch(() => 0) : Promise.resolve(0),
      ]);
      const pasos = [
        siguiente && { texto: `Ve la clase ${siguiente.num}: ${siguiente.titulo}`, enlace: siguiente.enlace },
        test && { texto: `Aprueba el ${test.titulo.replace(/^Test\b/, "test")} (+${test.puntos} puntos)`, enlace: test.enlace },
        tareas > 0 && { texto: tareas === 1 ? "Termina tu tarea pendiente" : `Termina tus ${tareas} tareas pendientes`, enlace: "/tareas" },
      ].filter(Boolean) as { texto: string; enlace: string }[];
      if (pasos.length) semanal = { hechasSemana, tareas, pasos };
    }

    return elegirAviso({ hoy, vistos, zona, directo, siguiente, test, semanal });
  } catch (e) {
    console.error("No se pudieron preparar los avisos", e instanceof Error ? e.message : e);   // un popup nunca rompe la página
    return null;
  }
}

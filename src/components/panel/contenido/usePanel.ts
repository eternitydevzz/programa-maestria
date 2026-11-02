"use client";
// Estado del panel de contenido: el cambio se ve al momento y se guarda en cola (uno detrás de otro, para no
// pisar la versión de un módulo con dos guardados a la vez). Si falla, vuelve a como estaba y dice por qué.
// Cada cambio deja en la pila cómo deshacerlo («↶ Deshacer»).
import { useCallback, useRef, useState } from "react";
import {
  deshacerPublicarModulo, guardarEstructura, guardarModulo, ordenarModulos, publicarModuloCompleto, renombrarClase, renombrarGrupo,
  type CambiosModulo, type ModuloPublicado,
} from "@/lib/acciones/contenido";
import { guardarClase } from "@/lib/acciones/editor-clase";
import { buscarClase, estructuraDe, moverModulo, type ClaseArbol, type ModuloArbol } from "@/lib/contenido/arbol";
import type { CambiosDatosClase } from "@/lib/contenido/editor";
import type { Resultado } from "@/lib/validacion";

export type EstadoGuardado = { tipo: "listo" | "guardando" | "guardado" | "error"; mensaje?: string };
type Paso = { etiqueta: string; deshacer: () => void };

// Vuelve al orden de «previos» (grupos y clases) sin traer sus datos viejos: títulos, nombres y versiones son los
// de ahora (si no, el siguiente guardado daría un conflicto falso)
function conOrdenDe(lista: ModuloArbol[], previos: ModuloArbol[]): ModuloArbol[] {
  const clases = new Map(lista.flatMap((m) => m.grupos.flatMap((g) => g.clases)).map((c) => [c.id, c]));
  return lista.map((m) => {
    const p = previos.find((x) => x.id === m.id);
    if (!p) return m;
    return { ...m, grupos: p.grupos.map((g) => ({ ...g, nombre: m.grupos.find((x) => x.id === g.id)?.nombre ?? g.nombre, clases: g.clases.map((c) => clases.get(c.id) ?? c) })) };
  });
}

const SIN_RED: Resultado<never> = { ok: false, error: { codigo: "red", mensaje: "Sin conexión. Revisa tu internet y vuelve a intentarlo." } };

export function usePanel(inicial: ModuloArbol[]) {
  const [lista, setLista] = useState(inicial);
  const [estado, setEstado] = useState<EstadoGuardado>({ tipo: "listo" });
  const [pila, setPila] = useState<Paso[]>([]);
  const actual = useRef(inicial); // la lista más reciente, para leer versiones dentro de la cola
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const pendientes = useRef(0);

  const poner = useCallback((nueva: ModuloArbol[] | ((l: ModuloArbol[]) => ModuloArbol[])) => {
    const valor = typeof nueva === "function" ? nueva(actual.current) : nueva;
    actual.current = valor;
    setLista(valor);
  }, []);

  // Guarda en cola. alFallar deshace el cambio en pantalla; alAcabar aplica lo que devuelve el servidor.
  const guardar = useCallback(<T,>(llamada: () => Promise<Resultado<T>>, alFallar: () => void, alAcabar?: (d: T) => void) => {
    pendientes.current++;
    setEstado({ tipo: "guardando" });
    cola.current = cola.current.then(async () => {
      const r = await llamada().catch(() => SIN_RED as Resultado<T>);
      pendientes.current--;
      if (r.ok) {
        alAcabar?.(r.datos);
        if (pendientes.current === 0) setEstado({ tipo: "guardado" });
      } else {
        alFallar();
        setEstado({ tipo: "error", mensaje: r.error.mensaje });
      }
    });
  }, []);

  // La pila vive también en una referencia: «Deshacer» lanza la acción FUERA del actualizador de estado (React lo
  // ejecuta dos veces en desarrollo y la acción se lanzaba dos veces: medido el 31 oct, dos entradas a 180 ms)
  const pilaRef = useRef<Paso[]>([]);
  const ponerPila = useCallback((nueva: Paso[]) => { pilaRef.current = nueva; setPila(nueva); }, []);
  const apilar = useCallback((paso: Paso) => ponerPila([...pilaRef.current.slice(-49), paso]), [ponerPila]);
  const deshacer = useCallback(() => {
    const ultimo = pilaRef.current[pilaRef.current.length - 1];
    if (!ultimo) return;
    ponerPila(pilaRef.current.slice(0, -1));
    ultimo.deshacer();
  }, [ponerPila]);

// El panel no cambia «publicado» con este campo (lo hace «Publicar módulo completo»)
  type CambiosArbol = Omit<CambiosModulo, "publicado">;
  const versionModulo = (id: string) => actual.current.find((m) => m.id === id)?.version ?? "";
  const ponerModulo = (id: string, cambio: Partial<ModuloArbol>) => poner((l) => l.map((m) => (m.id === id ? { ...m, ...cambio } : m)));

  // Módulo: título, visible, planes, drip o fecha
  function cambiarModulo(id: string, cambios: CambiosArbol, etiqueta: string, apilable = true) {
    const m = actual.current.find((x) => x.id === id);
    if (!m) return;
    const antes = Object.fromEntries(Object.keys(cambios).map((k) => [k, m[k as keyof CambiosArbol]])) as CambiosArbol;
    ponerModulo(id, cambios);
    if (apilable) apilar({ etiqueta, deshacer: () => cambiarModulo(id, antes, etiqueta, false) });
    guardar(() => guardarModulo(id, versionModulo(id), cambios), () => ponerModulo(id, antes), (d) => ponerModulo(id, { version: d.version }));
  }

  const ponerClase = (claseId: string, c: Partial<ClaseArbol>) =>
    poner((l) => l.map((m) => ({ ...m, grupos: m.grupos.map((g) => ({ ...g, clases: g.clases.map((x) => (x.id === claseId ? { ...x, ...c } : x)) })) })));

  // Datos de la clase (editor: «Solo programa completo», estado de producción, publicar, tipo, activo, duración).
  // Lo que sale en el árbol se ve al momento y se puede deshacer; tipo, activo y duración solo se guardan.
  function cambiarClase(claseId: string, cambios: CambiosDatosClase, etiqueta: string, apilable = true, alAcabar?: () => void) {
    const o = buscarClase(actual.current, claseId);
    if (!o) return;
    const enArbol = (c: CambiosDatosClase): Partial<ClaseArbol> => ({
      ...(c.soloCompleto !== undefined && { soloCompleto: c.soloCompleto }),
      ...(c.estadoProduccion !== undefined && { estadoProduccion: c.estadoProduccion }),
      ...(c.publicada !== undefined && { estado: c.publicada ? "publicada" : "borrador" }),
    });
    const antes: CambiosDatosClase = {
      ...(cambios.soloCompleto !== undefined && { soloCompleto: o.clase.soloCompleto }),
      ...(cambios.estadoProduccion !== undefined && { estadoProduccion: o.clase.estadoProduccion as CambiosDatosClase["estadoProduccion"] }),
      ...(cambios.publicada !== undefined && { publicada: o.clase.estado === "publicada" }),
    };
    ponerClase(claseId, enArbol(cambios));
    if (apilable && Object.keys(antes).length) apilar({ etiqueta, deshacer: () => cambiarClase(claseId, antes, etiqueta, false) });
    guardar(
      () => guardarClase(claseId, buscarClase(actual.current, claseId)?.clase.version ?? "", cambios),
      () => ponerClase(claseId, enArbol(antes)),
      (d) => { ponerClase(claseId, { version: d.version }); alAcabar?.(); },
    );
  }

  function cambiarTituloClase(claseId: string, titulo: string, apilable = true) {
    const o = buscarClase(actual.current, claseId);
    if (!o || o.clase.titulo === titulo) return;
    const antes = o.clase.titulo;
    ponerClase(claseId, { titulo });
    if (apilable) apilar({ etiqueta: "Renombrar clase", deshacer: () => cambiarTituloClase(claseId, antes, false) });
    guardar(
      () => renombrarClase(claseId, buscarClase(actual.current, claseId)?.clase.version ?? "", titulo),
      () => ponerClase(claseId, { titulo: antes }),
      (d) => ponerClase(claseId, { version: d.version }),
    );
  }

  function cambiarNombreGrupo(grupoId: string, nombre: string, apilable = true) {
    const g0 = actual.current.flatMap((m) => m.grupos).find((g) => g.id === grupoId);
    if (!g0 || g0.nombre === nombre) return;
    const antes = g0.nombre;
    const ponerGrupo = (n: string) => poner((l) => l.map((m) => ({ ...m, grupos: m.grupos.map((g) => (g.id === grupoId ? { ...g, nombre: n } : g)) })));
    ponerGrupo(nombre);
    if (apilable) apilar({ etiqueta: "Renombrar grupo", deshacer: () => cambiarNombreGrupo(grupoId, antes, false) });
    guardar(() => renombrarGrupo(grupoId, nombre), () => ponerGrupo(antes));
  }

  function reordenarModulo(id: string, indice: number, apilable = true) {
    const antes = actual.current;
    const nueva = moverModulo(antes, id, indice);
    if (nueva === antes || nueva.every((m, i) => m.id === antes[i].id)) return;
    const posAntes = antes.findIndex((m) => m.id === id);
    poner(nueva);
    if (apilable) apilar({ etiqueta: "Mover módulo", deshacer: () => reordenarModulo(id, posAntes, false) });
    guardar(
      () => ordenarModulos(nueva.map((m) => m.id)),
      () => poner((l) => antes.map((m) => l.find((x) => x.id === m.id) ?? m)),
      // El drip sigue al orden: semanas y versiones nuevas que devuelve el servidor
      (mods) => {
        const porId = new Map(mods.map((x) => [x.id, x]));
        poner((l) => l.map((m) => { const r = porId.get(m.id); return r ? { ...m, dripMembresia: r.dripMembresia, dripCompleto: r.dripCompleto, version: r.version } : m; }));
      },
    );
  }

  // Estructura: la lista ya movida (arrastrar, ↑ ↓, «Mover a…»). Se guardan los módulos tocados y se ponen sus números nuevos.
  function aplicarEstructura(nueva: ModuloArbol[], afectados: string[], etiqueta: string, apilable = true) {
    const antes = actual.current;
    if (nueva === antes) return;
    const previos = antes.filter((m) => afectados.includes(m.id));
    poner(nueva);
    const restaurar = () => poner((l) => conOrdenDe(l, previos));
    if (apilable) apilar({ etiqueta, deshacer: () => aplicarEstructura(conOrdenDe(actual.current, previos), afectados, etiqueta, false) });
    guardar(
      () => guardarEstructura(estructuraDe(actual.current, afectados)),
      restaurar,
      (renumeradas) => {
        const porId = new Map(renumeradas.map((c) => [c.id, c]));
        poner((l) => l.map((m) => ({ ...m, grupos: m.grupos.map((g) => ({ ...g, clases: g.clases.map((c) => { const r = porId.get(c.id); return r ? { ...c, num: r.num, version: r.version } : c; }) })) })));
      },
    );
  }

  // «Publicar módulo completo» (entrega 4): el módulo y todas sus clases en borrador. Se apila al acabar, cuando ya se
  // sabe qué clases cambiaron; «Deshacer» devuelve a borrador solo esas (y el módulo, si lo estaba).
  function aplicarEstado(id: string, d: ModuloPublicado, estado: "publicada" | "borrador") {
    const porId = new Map(d.clases.map((c) => [c.id, c.version]));
    poner((l) => l.map((m) => m.id !== id ? m : {
      ...m, version: d.moduloVersion || m.version, estado: d.moduloEstabaEnBorrador ? estado : m.estado,
      grupos: m.grupos.map((g) => ({ ...g, clases: g.clases.map((c) => (porId.has(c.id) ? { ...c, estado, version: porId.get(c.id)! } : c)) })),
    }));
  }
  function publicarModulo(id: string) {
    guardar(() => publicarModuloCompleto(id), () => {}, (d) => {
      aplicarEstado(id, d, "publicada");
      apilar({
        etiqueta: "Publicar módulo completo",
        deshacer: () => guardar(() => deshacerPublicarModulo(id, d.clases.map((c) => c.id), d.moduloEstabaEnBorrador), () => {}, (r) => aplicarEstado(id, r, "borrador")),
      });
    });
  }

  // Al guardar el ID de Bunny en el editor: el filtro «Sin vídeo» del árbol lo sabe sin recargar
  const marcarVideo = (claseId: string, conVideo: boolean) => ponerClase(claseId, { conVideo });

  return { lista, estado, pila, deshacer, guardar, cambiarModulo, cambiarClase, cambiarTituloClase, cambiarNombreGrupo, reordenarModulo, aplicarEstructura, publicarModulo, marcarVideo };
}

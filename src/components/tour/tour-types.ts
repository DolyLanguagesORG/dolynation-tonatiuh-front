/**
 * Tipos del motor de recorridos guiados (el "tour" de la app).
 *
 * El motor es **agnóstico del contenido**: no sabe qué se enseña ni dónde.
 * Solo sabe dónde se hace clic (el `target`) y qué se dice (el texto).
 * Los recorridos concretos viven en `tour-definitions.ts` y sus textos en el
 * diccionario de la interfaz (`src/i18n/locales/*.json`).
 */

/** Los recorridos que existen. El `id` es estable: se guarda en el navegador. */
export const TOUR_IDS = [
  "basics",
  "generate",
  "readings",
  "read",
  "profile",
  "glossary",
] as const;

export type TourId = (typeof TOUR_IDS)[number];

/**
 * Comprobación de tipo para los ids que llegan de `localStorage` o de un
 * evento externo: un id desconocido no debe romper la app.
 */
export function isTourId(value: unknown): value is TourId {
  return (
    typeof value === "string" &&
    (TOUR_IDS as readonly string[]).includes(value)
  );
}

/** Dónde se coloca la tarjeta del recorrido respecto al elemento resaltado. */
export type TourPlacement = "top" | "bottom" | "left" | "right" | "center";

/** Los momentos que el motor mide (ver `tour-engine.tsx`). */
export type TourAction = "start" | "step" | "complete" | "skip" | "abort";

/**
 * El estado real del usuario, para decidir qué pasos aplican.
 *
 * Un paso cuyo `when` devuelve `false` **no se muestra**: no es un error, es
 * el recorrido adaptándose a la situación de quien lo está viendo (por
 * ejemplo, el paso de la evaluación solo aparece si la lectura sigue sin
 * evaluarse).
 */
export interface TourRunContext {
  /** El usuario ya tiene al menos una lectura creada. */
  hasReadings: boolean;
  /** Cuántas lecturas tiene en total (para los textos que se adaptan). */
  readingsCount: number;
  /** Cuántas entradas tiene en el glosario (idem). */
  glossaryCount: number;
  /** El onboarding está completo (plan + idiomas + categorías). */
  isOnboardingComplete: boolean;
  /** La lectura abierta ya fue evaluada (si el recorrido va de una lectura). */
  isReadingEvaluated: boolean;
}

/** El contexto por omisión: nada se sabe todavía. */
export const EMPTY_TOUR_RUN_CONTEXT: TourRunContext = {
  hasReadings: false,
  readingsCount: 0,
  glossaryCount: 0,
  isOnboardingComplete: false,
  isReadingEvaluated: false,
};

export interface TourStep {
  /** Identificador estable del paso (para depurar y para el evento). */
  id: string;
  /**
   * Selector CSS del elemento que se resalta. Si está vacío, el paso se
   * muestra centrado (sin ancla): sirve para los saludos.
   */
  target: string;
  title: string;
  /**
   * El texto del paso.
   *
   * Puede ser una **función** del estado real del usuario: hay recorridos
   * que solo tienen sentido con una cosa o con otra (explicar un glosario
   * vacío no es lo mismo que explicar uno lleno). La función se resuelve en
   * el momento de pintar el paso, así que el texto siempre está al día.
   */
  body: string | ((context: TourRunContext) => string);
  /** Dónde va la tarjeta. Por omisión, el motor la calcula. */
  placement?: TourPlacement;
  /**
   * Un paso **imprescindible** cuya ancla no aparece aborta el recorrido
   * entero: significa que la pantalla cambió y el recorrido quedó obsoleto.
   *
   * Por omisión todos los pasos son prescindibles: un recorrido que se traba
   * es peor que un recorrido que se salta un paso.
   */
  required?: boolean;
  /** Condición de visibilidad según el estado real del usuario. */
  when?: (context: TourRunContext) => boolean;
}

export interface TourDefinition {
  id: TourId;
  title: string;
  summary: string;
  /**
   * La ruta donde vive el recorrido. Si termina en `*`, es un prefijo
   * (`/readings/*` es la lectura concreta, no el listado).
   */
  route: string;
  /**
   * La versión del contenido. Si sube, el recorrido vuelve a ofrecerse:
   * el texto cambió y merece otra vuelta.
   */
  version: number;
  steps: TourStep[];
}

/**
 * ¿La ruta actual es la de un recorrido?
 *
 * Se usa para decidir si un recorrido puede empezar ya o si hay que navegar
 * primero a su pantalla.
 */
export function matchesTourRoute(pathname: string, route: string): boolean {
  if (route.endsWith("*")) {
    return pathname.startsWith(route.slice(0, -1));
  }
  return pathname === route;
}

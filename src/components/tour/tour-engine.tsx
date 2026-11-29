"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { getTourRecord, writeTourStatus } from "./tour-storage";
import {
  EMPTY_TOUR_RUN_CONTEXT,
  type TourAction,
  type TourDefinition,
  type TourId,
  type TourRunContext,
  type TourStep,
} from "./tour-types";
import { useNavigationGuardContext } from "@/context/navigation-guard-context";

/**
 * El id del contenedor de la app. Durante un recorrido se vuelve **inerte**
 * (`inert`): el contenido no recibe el foco ni el clic, y los lectores de
 * pantalla solo leen la tarjeta del recorrido. Al terminar, se le quita.
 */
export const TOUR_APP_ROOT_ID = "doly-app-root";

export interface TourController {
  /** El recorrido que se está mostrando (si hay alguno). */
  activeTour: TourDefinition | null;
  /** El paso actual (si hay alguno). */
  currentStep: TourStep | null;
  /** El índice del paso actual, empezando en 0. */
  stepIndex: number;
  /** Cuántos pasos tiene el recorrido (los que aplican, no los que hay). */
  totalSteps: number;
  /** ¿Hay un recorrido en marcha? */
  isRunning: boolean;
  /** Empieza un recorrido por su id. */
  start: (tourId: TourId) => void;
  /** El paso siguiente (o termina el recorrido si era el último). */
  next: () => void;
  /** El paso anterior. */
  previous: () => void;
  /** Cierra el recorrido y lo marca como saltado. */
  skip: () => void;
  /** Cierra el recorrido y lo marca como terminado. */
  finish: () => void;
  /** Ya se ofreció este recorrido (y su contenido no cambió desde entonces). */
  hasSeen: (tourId: TourId) => boolean;
  /** Las páginas publican lo que saben del estado real del usuario. */
  publishRunContext: (patch: Partial<TourRunContext>) => void;
  /**
   * El overlay avisa de que el ancla de un paso no aparece: el motor decide
   * si se salta el paso o aborta el recorrido.
   */
  reportMissingAnchor: (stepId: string) => void;
}

const TourContext = createContext<TourController | null>(null);

/**
 * El evento que el motor emite en `window` para que alguien pueda medirlo
 * (Plausible, PostHog, un log) sin tocar el motor.
 *
 * ```
 * window.addEventListener("doly:tour", (event) => {
 *   console.log(event.detail); // { action: "complete", tourId: "basics", ... }
 * });
 * ```
 */
function emitTourEvent(action: TourAction, detail: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent("doly:tour", { detail: { action, ...detail } }),
    );
  } catch {
    // Medir es un extra: si no se puede emitir el evento, no se rompe nada.
  }
}

export interface TourProviderProps {
  children: ReactNode;
  /** Los recorridos disponibles (los construye `tour-definitions.ts`). */
  tours: TourDefinition[];
  /** Lo que ya se sabe del usuario cuando arranca la app. */
  initialRunContext?: Partial<TourRunContext>;
}

/**
 * El motor de los recorridos guiados.
 *
 * Es el único que sabe cómo se avanza, qué se guarda y cuándo se devuelve
 * el foco. No sabe qué se enseña: eso es lo de `tour-definitions.ts`.
 */
export function TourProvider({
  children,
  tours,
  initialRunContext,
}: TourProviderProps) {
  const [activeTourId, setActiveTourId] = useState<TourId | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [runContext, setRunContext] = useState<TourRunContext>({
    ...EMPTY_TOUR_RUN_CONTEXT,
    ...initialRunContext,
  });
  /** El elemento que tenía el foco antes de empezar: hay que devolvérselo. */
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const activeTour = useMemo(
    () => tours.find((tour) => tour.id === activeTourId) ?? null,
    [tours, activeTourId],
  );

  /**
   * El candado de navegación (`NavigationGuardProvider`) abre su diálogo con
   * `showModal()`, que es el **top layer** nativo: mientras está abierto, el
   * resto del documento queda inerte, y los botones del recorrido morirían.
   *
   * Por eso: no se arranca un recorrido con un candado activo, y si se abre
   * uno con el recorrido en marcha, el recorrido se cierra (sin marcarlo como
   * visto: la persona no ha podido verlo).
   */
  const navigationGuard = useNavigationGuardContext();
  const hasActiveGuard = navigationGuard?.hasActiveGuard ?? false;

  /**
   * Los pasos que **aplican**: los que su condición (`when`) acepta con el
   * estado real del usuario. Un paso que no aplica no cuenta ni aparece.
   */
  const steps = useMemo(() => {
    if (!activeTour) return [];
    return activeTour.steps.filter((step) =>
      step.when ? step.when(runContext) : true,
    );
  }, [activeTour, runContext]);

  const currentStep = steps[stepIndex] ?? null;
  const isRunning = activeTour !== null;

  const close = useCallback(() => {
    setActiveTourId(null);
    setStepIndex(0);
    const focusTarget = previousFocusRef.current;
    previousFocusRef.current = null;
    if (focusTarget && typeof focusTarget.focus === "function") {
      // En el siguiente fotograma: el elemento puede haberse desmontado
      // mientras el recorrido estaba en marcha.
      window.requestAnimationFrame(() => {
        if (document.contains(focusTarget)) focusTarget.focus();
      });
    }
  }, []);

  const start = useCallback(
    (tourId: TourId) => {
      if (hasActiveGuard) return;
      const tour = tours.find((item) => item.id === tourId);
      if (!tour) return;
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setStepIndex(0);
      setActiveTourId(tourId);
      emitTourEvent("start", { tourId, route: tour.route });
    },
    [tours, hasActiveGuard],
  );

  const finish = useCallback(() => {
    if (!activeTour) return;
    writeTourStatus(activeTour.id, "completed", activeTour.version);
    emitTourEvent("complete", {
      tourId: activeTour.id,
      total: steps.length,
    });
    close();
  }, [activeTour, steps.length, close]);

  const next = useCallback(() => {
    if (!activeTour) return;
    if (stepIndex + 1 < steps.length) {
      const nextIndex = stepIndex + 1;
      setStepIndex(nextIndex);
      emitTourEvent("step", {
        tourId: activeTour.id,
        step: nextIndex + 1,
        total: steps.length,
      });
      return;
    }
    finish();
  }, [activeTour, stepIndex, steps.length, finish]);

  const previous = useCallback(() => {
    if (stepIndex <= 0) return;
    setStepIndex(stepIndex - 1);
  }, [stepIndex]);

  const skip = useCallback(() => {
    if (!activeTour) return;
    writeTourStatus(activeTour.id, "skipped", activeTour.version);
    emitTourEvent("skip", { tourId: activeTour.id });
    close();
  }, [activeTour, close]);

  const hasSeen = useCallback(
    (tourId: TourId) => {
      const tour = tours.find((item) => item.id === tourId);
      if (!tour) return false;
      return getTourRecord(tourId, tour.version) !== null;
    },
    [tours],
  );

  const publishRunContext = useCallback((patch: Partial<TourRunContext>) => {
    setRunContext((previous) => ({ ...previous, ...patch }));
  }, []);

  /**
   * Se llama cuando el ancla de un paso no aparece.
   *
   * Un paso prescindible se salta (el recorrido sigue); uno imprescindible
   * aborta el recorrido entero, porque significa que la pantalla cambió y el
   * recorrido quedó obsoleto.
   */
  const reportMissingAnchor = useCallback(
    (stepId: string) => {
      if (!activeTour || !currentStep || currentStep.id !== stepId) return;
      if (currentStep.required) {
        emitTourEvent("abort", { tourId: activeTour.id, stepId });
        close();
        return;
      }
      next();
    },
    [activeTour, currentStep, next, close],
  );

  // La app se vuelve inerte mientras el recorrido está en marcha.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.getElementById(TOUR_APP_ROOT_ID);
    if (!root) return;
    if (isRunning) {
      root.setAttribute("inert", "");
    } else {
      root.removeAttribute("inert");
    }
    return () => {
      root.removeAttribute("inert");
    };
  }, [isRunning]);

  // Si se abre un candado de navegación con el recorrido en marcha, el
  // recorrido sigue vivo: el diálogo del candado está en el top layer
  // nativo, así que el recorrido queda inerte **mientras** el diálogo está
  // abierto y vuelve a ser usable al cerrarlo.
  //
  // Lo que sí hay que evitar es el Escape doble: el `Escape` del tour y el
  // `cancel` del `<dialog>` nativo se dispararían a la vez (el tour se
  // saltaría sin que la persona haya terminado de verlo). El overlay lo
  // comprueba antes de actuar.

  const value = useMemo<TourController>(
    () => ({
      activeTour,
      currentStep,
      stepIndex,
      totalSteps: steps.length,
      isRunning,
      start,
      next,
      previous,
      skip,
      finish,
      hasSeen,
      publishRunContext,
      reportMissingAnchor,
    }),
    [
      activeTour,
      currentStep,
      stepIndex,
      steps.length,
      isRunning,
      start,
      next,
      previous,
      skip,
      finish,
      hasSeen,
      publishRunContext,
      reportMissingAnchor,
    ],
  );

  return (
    <TourContext.Provider value={value}>{children}</TourContext.Provider>
  );
}

/**
 * El control del recorrido.
 *
 * Lanza un error si se usa fuera del proveedor: es un fallo de montaje, no
 * algo que deba pasar en silencio.
 */
export function useTour(): TourController {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error("useTour debe usarse dentro de un <TourProvider>.");
  }
  return context;
}

/**
 * Publica lo que una pantalla sabe del estado real del usuario (por ejemplo,
 * si la lectura abierta ya fue evaluada).
 *
 * Es **opcional**: si no hay proveedor, no hace nada (así una pantalla
 * suelta —o un test— no se rompe).
 */
export function useTourRunContext(patch: Partial<TourRunContext>): void {
  const context = useContext(TourContext);
  const publish = context?.publishRunContext;
  // Se serializa para que el efecto solo corra cuando **cambia** el valor.
  const serialized = JSON.stringify(patch);

  useEffect(() => {
    if (!publish) return;
    publish(JSON.parse(serialized) as Partial<TourRunContext>);
  }, [publish, serialized]);
}

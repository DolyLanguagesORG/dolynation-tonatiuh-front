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

import { usePathname } from "next/navigation";

import { getTourRecord, writeTourStatus } from "./tour-storage";
import {
  EMPTY_TOUR_RUN_CONTEXT,
  matchesTourRoute,
  type TourAction,
  type TourDefinition,
  type TourId,
  type TourRunContext,
  type TourStep,
} from "./tour-types";
import { useNavigationGuardContext } from "@/context/navigation-guard-context";
import { useIsHydrated } from "@/hooks/use-is-hydrated";

/**
 * El id del contenedor de la app. Durante un recorrido se vuelve **inerte**
 * (`inert`): el contenido no recibe el foco ni el clic, y los lectores de
 * pantalla solo leen la tarjeta del recorrido. Al terminar, se le quita.
 */
export const TOUR_APP_ROOT_ID = "doly-app-root";

export interface TourController {
  /** Todos los recorridos disponibles. */
  tours: TourDefinition[];
  /** Lo que se sabe del usuario ahora mismo (lo publican las pantallas). */
  runContext: TourRunContext;
  /** El recorrido de la pantalla en la que está la persona (si hay uno). */
  currentRouteTour: TourDefinition | null;
  /** ¿Hay un candado de navegación activo (una operación en curso)? */
  hasActiveGuard: boolean;
  /**
   * Abre la ayuda de la pantalla actual: arranca su recorrido y, si la
   * pantalla no tiene ninguno, abre el hub con todos.
   */
  openCurrentScreenHelp: () => void;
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
  /** El recorrido pendiente: el que pidió el hub y espera a su pantalla. */
  pendingTourId: TourId | null;
  /** ¿El hub de ayuda está abierto? */
  isHubOpen: boolean;
  /** Abre el hub de ayuda (la lista de recorridos). */
  openHub: () => void;
  /** Cierra el hub de ayuda. */
  closeHub: () => void;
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
   * Pide un recorrido. Si la pantalla actual no es la suya, queda **pendiente**
   * y arranca en cuanto la pantalla avise de que está lista.
   */
  requestTour: (tourId: TourId) => void;
  /**
   * La pantalla que hospeda un recorrido avisa de que ya puede empezar.
   */
  startPendingTour: (tourId: TourId) => void;
  /**
   * Marca un recorrido como visto sin haberlo recorrido (la persona lo
   * saltó en el modal de bienvenida).
   */
  dismiss: (tourId: TourId) => void;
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
  /**
   * El recorrido que se pidió pero cuya pantalla todavía no está lista.
   *
   * Vive en el motor (que está en el layout) para que sobreviva a una
   * navegación: el hub pide el recorrido, navega a la pantalla, y esa
   * pantalla avisa cuando sus datos han llegado.
   */
  const [pendingTourId, setPendingTourId] = useState<TourId | null>(null);
  /** El hub de ayuda (la lista de recorridos). */
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [runContext, setRunContext] = useState<TourRunContext>({
    ...EMPTY_TOUR_RUN_CONTEXT,
    ...initialRunContext,
  });
  const pathname = usePathname();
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

  /**
   * El recorrido de la pantalla en la que está la persona.
   *
   * Cada recorrido declara la ruta en la que vive (`/readings/*` es la
   * lectura concreta, no el listado). Es lo que hace que el botón de
   * ayuda abra **el** recorrido de la pantalla, no el hub entero.
   */
  const currentRouteTour = useMemo(
    () => tours.find((tour) => matchesTourRoute(pathname, tour.route)) ?? null,
    [tours, pathname],
  );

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

  const openCurrentScreenHelp = useCallback(() => {
    if (currentRouteTour) {
      start(currentRouteTour.id);
      return;
    }
    setIsHubOpen(true);
  }, [currentRouteTour, start]);

  const openHub = useCallback(() => setIsHubOpen(true), []);
  const closeHub = useCallback(() => setIsHubOpen(false), []);

  /**
   * Pide un recorrido.
   *
   * Si la pantalla actual es la del recorrido, empieza ya. Si no, queda
   * pendiente: la pantalla de destino lo arranca cuando esté lista (sus
   * datos ya han cargado y sus anclas existen).
   */
  const requestTour = useCallback(
    (tourId: TourId) => {
      const tour = tours.find((item) => item.id === tourId);
      if (!tour) return;
      if (matchesTourRoute(pathname, tour.route)) {
        setPendingTourId(null);
        start(tourId);
        return;
      }
      setPendingTourId(tourId);
    },
    [tours, pathname, start],
  );

  /** La pantalla avisa de que ya puede arrancar el recorrido pendiente. */
  const startPendingTour = useCallback(
    (tourId: TourId) => {
      if (pendingTourId !== tourId) return;
      setPendingTourId(null);
      start(tourId);
    },
    [pendingTourId, start],
  );

  /** Marca un recorrido como visto sin haberlo recorrido. */
  const dismiss = useCallback(
    (tourId: TourId) => {
      const tour = tours.find((item) => item.id === tourId);
      if (!tour) return;
      writeTourStatus(tourId, "skipped", tour.version);
      emitTourEvent("skip", { tourId });
    },
    [tours],
  );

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
      tours,
      runContext,
      currentRouteTour,
      openCurrentScreenHelp,
      hasActiveGuard,
      activeTour,
      currentStep,
      stepIndex,
      totalSteps: steps.length,
      isRunning,
      pendingTourId,
      isHubOpen,
      openHub,
      closeHub,
      start,
      next,
      previous,
      skip,
      finish,
      hasSeen,
      publishRunContext,
      requestTour,
      startPendingTour,
      dismiss,
      reportMissingAnchor,
    }),
    [
      tours,
      runContext,
      currentRouteTour,
      openCurrentScreenHelp,
      hasActiveGuard,
      activeTour,
      currentStep,
      stepIndex,
      steps.length,
      isRunning,
      pendingTourId,
      isHubOpen,
      openHub,
      closeHub,
      start,
      next,
      previous,
      skip,
      finish,
      hasSeen,
      publishRunContext,
      requestTour,
      startPendingTour,
      dismiss,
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
 * Si no hay proveedor, devuelve un control **vacío**: el recorrido es una
 * mejora, no una pieza crítica, y un componente que lo use (el botón de la
 * cabecera, la tarjeta del perfil) no puede romperse por no estar dentro del
 * proveedor. En la app siempre lo está (el layout monta el `TourRoot`).
 */
const NOOP_TOUR_CONTROLLER: TourController = {
  tours: [],
  runContext: EMPTY_TOUR_RUN_CONTEXT,
  currentRouteTour: null,
  openCurrentScreenHelp: () => {},
  hasActiveGuard: false,
  activeTour: null,
  currentStep: null,
  stepIndex: 0,
  totalSteps: 0,
  isRunning: false,
  pendingTourId: null,
  isHubOpen: false,
  openHub: () => {},
  closeHub: () => {},
  start: () => {},
  next: () => {},
  previous: () => {},
  skip: () => {},
  finish: () => {},
  hasSeen: () => false,
  publishRunContext: () => {},
  requestTour: () => {},
  startPendingTour: () => {},
  dismiss: () => {},
  reportMissingAnchor: () => {},
};

export function useTour(): TourController {
  const context = useContext(TourContext);
  return context ?? NOOP_TOUR_CONTROLLER;
}

/**
 * La pantalla que **hospeda** un recorrido avisa de que ya puede arrancar.
 *
 * Se usa con `isReady`: las pantallas que cargan datos (la lectura, el
 * perfil, el glosario) solo arrancan el recorrido cuando ya tienen lo que
 * necesitan, para que las anclas existan y no haya que saltarse pasos.
 */
export function useTourHost(tourId: TourId, isReady: boolean): void {
  const { pendingTourId, startPendingTour, hasSeen, start, hasActiveGuard } =
    useTour();
  const isHydrated = useIsHydrated();

  useEffect(() => {
    if (!isHydrated || !isReady) return;

    // Alguien lo pidio desde el hub: queda pendiente de esta pantalla.
    if (pendingTourId === tourId) {
      startPendingTour(tourId);
      return;
    }

    // Hay una operacion en curso (generando, pagando, guardando): no se
    // interrumpe con un recorrido.
    if (hasActiveGuard) return;

    // Es la primera vez que la persona llega a esta pantalla: se le
    // ensena sola. Si lo completa o lo salta, queda marcado y no vuelve.
    if (hasSeen(tourId)) return;
    start(tourId);
  }, [
    isHydrated,
    isReady,
    pendingTourId,
    tourId,
    startPendingTour,
    hasSeen,
    start,
    hasActiveGuard,
  ]);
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

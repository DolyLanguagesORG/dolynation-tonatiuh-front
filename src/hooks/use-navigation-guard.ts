"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";

import { NavigationGuardContext } from "@/context/navigation-guard-context";

/**
 * `useLayoutEffect` en el cliente, `useEffect` en el servidor.
 *
 * El candado tiene que estar **fuera** antes de que la pantalla se
 * repinte. Con un `useEffect` normal, hay un instante (entre el pintado y
 * los efectos) en el que la pantalla ya muestra el resultado de la
 * operacion pero el candado sigue puesto: si la persona navega en ese
 * instante, el `beforeunload` le impide salir de la pagina.
 */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface UseNavigationGuardOptions {
  /** Activa el bloqueo preventivo ante recargas, cierre o navegación hacia atrás/enlaces. */
  active: boolean;
  /** Mensaje explicativo mostrado al usuario cuando intenta abandonar el flujo activo. */
  message: string;
  /** Título opcional del diálogo de confirmación. */
  title?: string;
  /** Callback ejecutado cuando el usuario confirma abandonar el flujo protegido. */
  onConfirmLeave?: () => void;
}

export interface UseNavigationGuardReturn {
  /** Permite la siguiente navegación programática (`router.replace`, `push` o redirect) sin interceptarla. */
  allowNextNavigation: () => void;
}

/**
 * Registra un candado preventivo de navegación mientras `active` sea `true`.
 * Si se renderiza fuera de `<NavigationGuardProvider>` (por ejemplo en pruebas unitarias
 * aisladas), aplica al menos el listener local de `beforeunload` sin lanzar errores.
 */
export function useNavigationGuard({
  active,
  message,
  title,
  onConfirmLeave,
}: UseNavigationGuardOptions): UseNavigationGuardReturn {
  const guardId = useId();
  const context = useContext(NavigationGuardContext);
  const localBypassRef = useRef(false);
  const onConfirmLeaveRef = useRef(onConfirmLeave);

  useEffect(() => {
    onConfirmLeaveRef.current = onConfirmLeave;
  }, [onConfirmLeave]);

  const stableOnConfirmLeave = useCallback(() => {
    onConfirmLeaveRef.current?.();
  }, []);

  const registerGuard = context?.registerGuard;
  const unregisterGuard = context?.unregisterGuard;
  const contextAllowNext = context?.allowNextNavigation;

  useIsomorphicLayoutEffect(() => {
    if (!registerGuard || !unregisterGuard) {
      return;
    }

    if (!active) {
      unregisterGuard(guardId);
      return;
    }

    registerGuard({
      id: guardId,
      message,
      title,
      onConfirmLeave: stableOnConfirmLeave,
    });
    return () => {
      unregisterGuard(guardId);
    };
  }, [
    active,
    guardId,
    message,
    registerGuard,
    stableOnConfirmLeave,
    title,
    unregisterGuard,
  ]);

  useEffect(() => {
    if (context || typeof window === "undefined" || !active) {
      localBypassRef.current = false;
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      if (localBypassRef.current) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [active, context]);

  const allowNextNavigation = useCallback(() => {
    if (contextAllowNext) {
      contextAllowNext();
      return;
    }
    localBypassRef.current = true;
  }, [contextAllowNext]);

  return { allowNextNavigation };
}

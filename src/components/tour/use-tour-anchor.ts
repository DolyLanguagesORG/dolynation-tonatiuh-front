"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Cuántas veces se busca el ancla antes de darla por perdida.
 *
 * El elemento puede aparecer tarde: la lectura tarda en cargar, la tarjeta
 * de la racha se pinta después de pedir los datos. Por eso se reintenta en
 * lugar de fallar a la primera.
 */
const RESOLVE_ATTEMPTS = 12;
const RESOLVE_INTERVAL_MS = 120;

export interface TourAnchor {
  /** El elemento resaltado (si se encontró). */
  element: HTMLElement | null;
  /** Su posición en la ventana, para colocar la tarjeta. */
  rect: DOMRect | null;
  /** Todavía se está buscando: no se dibuja nada todavía. */
  isResolving: boolean;
  /** No existe (o no apareció): el paso se salta. */
  isMissing: boolean;
}

/** ¿La persona pidió menos movimiento? */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Lo que se sabe de un ancla, con el `target` al que pertenece. */
interface ResolvedAnchor {
  target: string;
  element: HTMLElement | null;
  rect: DOMRect | null;
  isMissing: boolean;
}

/** Dos rectángulos iguales (para no repintar en cada scroll). */
function sameRect(a: DOMRect, b: DOMRect): boolean {
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

/**
 * Resuelve el ancla de un paso y la sigue mientras la página se mueve.
 *
 * Devuelve el elemento, su rectángulo y si hay que saltarlo. El rectángulo
 * se recalcula en cada scroll y en cada resize: si la persona gira el móvil o
 * la página se desplaza sola, la tarjeta sigue pegada al elemento.
 */
export function useTourAnchor(target: string, enabled: boolean): TourAnchor {
  const [resolved, setResolved] = useState<ResolvedAnchor | null>(null);
  const elementRef = useRef<HTMLElement | null>(null);

  const measure = useCallback(() => {
    const element = elementRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    setResolved((previous) => {
      if (!previous || previous.element !== element) return previous;
      if (previous.rect && sameRect(previous.rect, rect)) return previous;
      return { ...previous, rect };
    });
  }, []);

  // Buscar el ancla (con reintentos: puede montarse después).
  useEffect(() => {
    if (!enabled || !target) {
      elementRef.current = null;
      return;
    }

    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;

    const resolve = (): void => {
      if (cancelled) return;
      const element = document.querySelector<HTMLElement>(target);
      if (element) {
        elementRef.current = element;
        setResolved({
          target,
          element,
          rect: element.getBoundingClientRect(),
          isMissing: false,
        });
        element.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
        return;
      }

      attempts += 1;
      if (attempts >= RESOLVE_ATTEMPTS) {
        setResolved({ target, element: null, rect: null, isMissing: true });
        return;
      }
      timer = window.setTimeout(resolve, RESOLVE_INTERVAL_MS);
    };

    // La primera búsqueda va en un temporizador: el efecto no debe pintar
    // nada de forma síncrona (provoca un repintado en cascada).
    timer = window.setTimeout(resolve, 0);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [target, enabled]);

  // Seguir al ancla cuando la página se mueve.
  useEffect(() => {
    const element = elementRef.current;
    if (!enabled || !element) return;

    let frame: number | undefined;
    const onMove = (): void => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
    };

    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);

    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [enabled, resolved?.element, measure]);

  // El estado solo vale si es del ancla que se está pidiendo ahora: al
  // cambiar de paso, el anterior deja de contar.
  const current = resolved && resolved.target === target ? resolved : null;

  return {
    element: current?.element ?? null,
    rect: current?.rect ?? null,
    isResolving: Boolean(enabled && target) && current === null,
    isMissing: current?.isMissing ?? false,
  };
}

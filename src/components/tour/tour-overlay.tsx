"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button, Eyebrow, Heading, Text } from "@/components/ui";
import { formatMessage, useLocale } from "@/i18n";
import { useTour } from "./tour-engine";
import { type TourPlacement } from "./tour-types";
import { useTourAnchor } from "./use-tour-anchor";

/** El ancho de la tarjeta en escritorio. */
const POPOVER_WIDTH = 340;
/** La distancia entre el elemento resaltado y la tarjeta. */
const POPOVER_GAP = 16;
/** El margen mínimo contra el borde de la ventana. */
const VIEWPORT_MARGIN = 12;
/** Lo que se "agranda" el recuadro del elemento resaltado. */
const HIGHLIGHT_PADDING = 6;
/** Por debajo de este ancho, la tarjeta se pega abajo (formato móvil). */
const COMPACT_BREAKPOINT = 640;

interface PopoverPosition {
  top: number;
  left: number;
}

/**
 * Dónde va la tarjeta.
 *
 * Primero se prueba la posición que pide el paso; si no cabe (la tarjeta se
 * saldría de la pantalla), se prueba la contraria; si tampoco, se recorta
 * contra el borde.
 */
export function computePopoverPosition(params: {
  rect: DOMRect | null;
  placement: TourPlacement;
  popoverWidth: number;
  popoverHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}): PopoverPosition {
  const {
    rect,
    placement,
    popoverWidth,
    popoverHeight,
    viewportWidth,
    viewportHeight,
  } = params;

  if (!rect || placement === "center") {
    return {
      top: Math.max(VIEWPORT_MARGIN, (viewportHeight - popoverHeight) / 2),
      left: Math.max(VIEWPORT_MARGIN, (viewportWidth - popoverWidth) / 2),
    };
  }

  const fits: Record<Exclude<TourPlacement, "center">, boolean> = {
    top: rect.top - popoverHeight - POPOVER_GAP >= VIEWPORT_MARGIN,
    bottom:
      rect.bottom + POPOVER_GAP + popoverHeight <=
      viewportHeight - VIEWPORT_MARGIN,
    left: rect.left - popoverWidth - POPOVER_GAP >= VIEWPORT_MARGIN,
    right:
      rect.right + POPOVER_GAP + popoverWidth <= viewportWidth - VIEWPORT_MARGIN,
  };

  const opposite: Record<Exclude<TourPlacement, "center">, Exclude<TourPlacement, "center">> = {
    top: "bottom",
    bottom: "top",
    left: "right",
    right: "left",
  };

  const resolved =
    !fits[placement] && fits[opposite[placement]] ? opposite[placement] : placement;

  let top = rect.top;
  let left = rect.left;

  switch (resolved) {
    case "top":
      top = rect.top - popoverHeight - POPOVER_GAP;
      break;
    case "bottom":
      top = rect.bottom + POPOVER_GAP;
      break;
    case "left":
      left = rect.left - popoverWidth - POPOVER_GAP;
      break;
    case "right":
      left = rect.right + POPOVER_GAP;
      break;
    default:
      break;
  }

  return {
    top: Math.min(
      Math.max(VIEWPORT_MARGIN, top),
      Math.max(VIEWPORT_MARGIN, viewportHeight - popoverHeight - VIEWPORT_MARGIN),
    ),
    left: Math.min(
      Math.max(VIEWPORT_MARGIN, left),
      Math.max(VIEWPORT_MARGIN, viewportWidth - popoverWidth - VIEWPORT_MARGIN),
    ),
  };
}

/**
 * El recorrido en pantalla: el velo con el hueco sobre el elemento, y la
 * tarjeta con el texto y los botones.
 *
 * Se dibuja en un `portal` al final del `body`: así el velo tapa **todo**
 * (incluido el `header` y el `sidebar`, que tienen su propio `z-index`) y no
 * le afecta el contexto de apilamiento de ninguna pantalla.
 */
export function TourOverlay() {
  const {
    activeTour,
    runContext,
    currentStep,
    stepIndex,
    totalSteps,
    next,
    previous,
    skip,
    reportMissingAnchor,
  } = useTour();
  const { t } = useLocale();

  const titleId = useId();
  const bodyId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverSize, setPopoverSize] = useState({
    width: POPOVER_WIDTH,
    height: 240,
  });
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  const target = currentStep?.target ?? "";
  const anchor = useTourAnchor(target, Boolean(currentStep));

  /**
   * Un paso sin ancla (el saludo) se muestra centrado y ya está listo. Un
   * paso con ancla solo se dibuja cuando el elemento **existe**: mientras se
   * busca, o si no aparece, no se pinta nada (el motor se encarga de saltarlo
   * o de abortar el recorrido).
   */
  const needsAnchor = Boolean(target);
  const isCardReady = !needsAnchor || anchor.element !== null;
  const showBackdrop = !needsAnchor;

  // La tarjeta se mide cuando aparece (para saber cuánto ocupa y colocarla).
  useLayoutEffect(() => {
    const element = popoverRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    setPopoverSize((previous) =>
      previous.width === rect.width && previous.height === rect.height
        ? previous
        : { width: rect.width, height: rect.height },
    );
  }, [currentStep?.id, currentStep?.title, currentStep?.body]);

  // El tamaño de la ventana (para colocar la tarjeta y decidir el formato).
  useEffect(() => {
    const update = (): void => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // El ancla de este paso no aparece: se lo dice al motor.
  useEffect(() => {
    if (!currentStep) return;
    if (!anchor.isMissing) return;
    reportMissingAnchor(currentStep.id);
  }, [anchor.isMissing, currentStep, reportMissingAnchor]);

  // El foco entra en la tarjeta en cada paso (y cuando la tarjeta aparece:
  // el ancla puede tardar un instante en resolverse).
  useEffect(() => {
    if (!currentStep) return;
    if (!isCardReady) return;
    popoverRef.current?.focus();
  }, [currentStep, isCardReady]);

  // Teclado: Escape sale, las flechas cambian de paso.
  useEffect(() => {
    if (!currentStep) return;

    const handleKeyDown = (event: KeyboardEvent): void => {
      // Si hay un `<dialog>` nativo abierto (por ejemplo, el candado de
      // navegación), es él quien manda: el `Escape` cerraría los dos a la vez
      // y el recorrido se saltaría sin que la persona lo haya terminado.
      if (document.querySelector("dialog[open]")) return;

      const targetElement = event.target as HTMLElement | null;
      const isTyping =
        targetElement?.tagName === "INPUT" ||
        targetElement?.tagName === "TEXTAREA" ||
        targetElement?.isContentEditable;
      if (isTyping) return;

      if (event.key === "Escape") {
        event.preventDefault();
        skip();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [currentStep, next, previous, skip]);
  if (!activeTour || !currentStep) return null;
  if (typeof document === "undefined") return null;

  const isCompact = viewport.width < COMPACT_BREAKPOINT;
  const position = computePopoverPosition({
    rect: anchor.rect,
    placement: currentStep.placement ?? "bottom",
    popoverWidth: popoverSize.width || POPOVER_WIDTH,
    popoverHeight: popoverSize.height,
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
  });

  const isLastStep = stepIndex + 1 >= totalSteps;

  /**
   * El texto del paso puede depender de lo que la persona tiene ya (un
   * glosario vacío no se explica igual que uno lleno). Se resuelve aquí, en
   * el momento de pintarlo, para que el texto esté siempre al día.
   */
  const stepBody =
    typeof currentStep.body === "function"
      ? currentStep.body(runContext)
      : currentStep.body;

  const handleTrapFocus = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Tab") return;
    const focusables = popoverRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <>
      {/* El velo: un recuadro con un `box-shadow` enorme que tapa todo menos
          el elemento resaltado. Es más barato que una máscara SVG y no
         depende del navegador. */}
      {anchor.rect ? (
        <div
          aria-hidden="true"
          data-testid="tour-spotlight"
          className="pointer-events-none fixed z-[90] rounded-lg ring-2 ring-white/85"
          style={{
            top: anchor.rect.top - HIGHLIGHT_PADDING,
            left: anchor.rect.left - HIGHLIGHT_PADDING,
            width: anchor.rect.width + HIGHLIGHT_PADDING * 2,
            height: anchor.rect.height + HIGHLIGHT_PADDING * 2,
            boxShadow: "0 0 0 9999px rgba(12, 12, 14, 0.62)",
          }}
        />
      ) : showBackdrop ? (
        <div
          aria-hidden="true"
          data-testid="tour-backdrop"
          className="fixed inset-0 z-[90] bg-ink/60"
        />
      ) : null}

      {/* La tarjeta del recorrido. */}
      {isCardReady && (
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        data-testid="tour-popover"
        onKeyDown={handleTrapFocus}
        className={
          isCompact
            ? "fixed inset-x-0 bottom-0 z-[100] flex max-h-[85dvh] w-full flex-col gap-4 rounded-t-2xl border-t border-default bg-surface p-5 shadow-2xl"
            : "fixed z-[100] flex w-[340px] flex-col gap-3.5 rounded-base border border-default bg-surface p-5 shadow-2xl"
        }
        style={isCompact ? undefined : { top: position.top, left: position.left }}
      >
        <div className="flex items-center justify-between gap-3">
          <Eyebrow tone="muted" className="text-[10px]">
            {activeTour.title}
          </Eyebrow>
          <span className="font-mono text-[10px] font-semibold tracking-wider text-muted tabular-nums">
            {formatMessage(t.tour.common.stepCounter, {
              current: stepIndex + 1,
              total: totalSteps,
            })}
          </span>
        </div>

        <Heading id={titleId} as="h2" variant="subsection">
          {currentStep.title}
        </Heading>

        <Text id={bodyId} variant="body" tone="body">
          {stepBody}
        </Text>

        {/* La barra de progreso. */}
        <div
          aria-hidden="true"
          className="h-1 w-full overflow-hidden rounded-full bg-neutral-secondary-medium"
        >
          <div
            className="h-full rounded-full bg-brand"
            style={{
              width: `${totalSteps > 0 ? ((stepIndex + 1) / totalSteps) * 100 : 0}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="xs"
            onClick={skip}
            className="normal-case tracking-normal"
          >
            {t.tour.common.skip}
          </Button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                variant="outline"
                size="xs"
                onClick={previous}
                className="normal-case tracking-normal"
              >
                {t.tour.common.back}
              </Button>
            )}
            <Button
              variant="primary"
              size="xs"
              onClick={next}
              className="normal-case tracking-normal"
              data-testid="tour-next"
            >
              {isLastStep ? t.tour.common.finish : t.tour.common.next}
            </Button>
          </div>
        </div>

        {/* El anuncio para los lectores de pantalla. */}
        <p className="sr-only" aria-live="polite">
          {formatMessage(t.tour.common.stepAnnouncement, {
            current: stepIndex + 1,
            total: totalSteps,
            title: currentStep.title,
          })}
        </p>
      </div>
      )}
    </>,
    document.body,
  );
}

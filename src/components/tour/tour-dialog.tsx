"use client";

import {
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from "react";
import { createPortal } from "react-dom";

import { Heading, IconButton, Text } from "@/components/ui";
import { useIsHydrated } from "@/hooks/use-is-hydrated";

export interface TourDialogHandle {
  /** Cierra el diálogo de inmediato (sin esperar al repintado). */
  close: () => void;
}

export interface TourDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Etiqueta del botón de cerrar (para el lector de pantalla). */
  closeLabel: string;
  children: ReactNode;
}

/**
 * El diálogo de los recorridos, sobre `<dialog>` nativo (`showModal()`).
 *
 * Va en un **portal** al `body`: el motor pone `inert` en el contenedor de la
 * app mientras un recorrido corre, y un `<dialog>` dentro de él quedaría
 * inerte también (y su `showModal()` deja inerte todo lo demás).
 */
export const TourDialog = forwardRef<TourDialogHandle, TourDialogProps>(
  function TourDialog(
    { open, onClose, title, description, closeLabel, children },
    ref,
  ) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();
    // Un portal no se puede renderizar en el servidor: si se hiciera, el
    // HTML del servidor y el del cliente no casarían (error de hidratación).
    const isHydrated = useIsHydrated();

    const closeNow = (): void => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (typeof dialog.close === "function") {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    };

    useImperativeHandle(ref, () => ({ close: closeNow }), []);

    useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      dialog.setAttribute("closedby", "any");

      if (open) {
        if (typeof dialog.showModal === "function") {
          if (!dialog.open) dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
        return;
      }

      closeNow();
    }, [open]);

    if (!isHydrated || typeof document === "undefined") return null;

    return createPortal(
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          // El `Escape` lo gestiona el diálogo: se cancela el cierre nativo
          // para que el estado de React sea el único que manda.
          event.preventDefault();
          onClose();
        }}
        className="m-auto max-h-[90dvh] w-[min(100%-2rem,34rem)] rounded-base border border-default bg-surface p-0 text-heading shadow-xl backdrop:bg-brand/45 backdrop:backdrop-blur-[1px]"
      >
        <div className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Heading id={titleId} as="h2" variant="subsection">
                {title}
              </Heading>
              {description ? (
                <Text id={descriptionId} variant="small" tone="muted">
                  {description}
                </Text>
              ) : null}
            </div>
            <IconButton
              icon="close"
              variant="ghost"
              size="sm"
              aria-label={closeLabel}
              onClick={onClose}
            />
          </div>

          {children}
        </div>
      </dialog>,
      document.body,
    );
  },
);

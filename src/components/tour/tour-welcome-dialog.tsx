"use client";

import { useRef } from "react";

import { Button, Icon, Text } from "@/components/ui";
import { useLocale } from "@/i18n";
import { TourDialog, type TourDialogHandle } from "./tour-dialog";

export interface TourWelcomeDialogProps {
  open: boolean;
  /** La persona cerró el diálogo sin verlo (la X, el Escape o "Ahora no"). */
  onDismiss: () => void;
  /** La persona ha elegido ver el recorrido. */
  onStart: () => void;
}

/**
 * El modal de la primera vez.
 *
 * Es lo primero que ve quien acaba de entrar: dice que hay un tutorial y
 * pregunta, sin imponer. Si se salta, no vuelve a aparecer (queda en la
 * memoria del navegador).
 */
export function TourWelcomeDialog({
  open,
  onDismiss,
  onStart,
}: TourWelcomeDialogProps) {
  const { t } = useLocale();
  const dialogRef = useRef<TourDialogHandle>(null);

  const handleStart = (): void => {
    // El diálogo se cierra **antes** de arrancar el recorrido: mientras un
    // `<dialog>` nativo está abierto, el resto del documento queda inerte.
    dialogRef.current?.close();
    onStart();
  };

  const handleDismiss = (): void => {
    dialogRef.current?.close();
    onDismiss();
  };

  return (
    <TourDialog
      ref={dialogRef}
      open={open}
      onClose={handleDismiss}
      title={t.tour.welcome.title}
      description={t.tour.welcome.description}
      closeLabel={t.tour.common.close}
    >
      <div className="flex items-start gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4">
        <span
          aria-hidden="true"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-base border border-default-medium bg-surface text-heading"
        >
          <Icon name="sparkles" size="sm" />
        </span>
        <Text variant="small" tone="body">
          {t.tour.welcome.body}
        </Text>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-default pt-4">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="normal-case tracking-normal"
          onClick={handleDismiss}
        >
          {t.tour.welcome.skip}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          className="normal-case tracking-normal"
          onClick={handleStart}
        >
          {t.tour.welcome.start}
        </Button>
      </div>
    </TourDialog>
  );
}

"use client";

import { IconButton } from "@/components/ui";
import { useLocale } from "@/i18n";
import { useTour } from "./tour-engine";

export interface TourHelpFabProps {
  className?: string;
}

/**
 * El botón de ayuda, flotante en la esquina inferior derecha.
 *
 * Va **dentro** del contenedor de la app (no en un portal): así, mientras
 * un recorrido está en marcha, el botón se vuelve inerte junto con todo
 * lo demás. Si flotara fuera, seguiría siendo pulsable y abriría el hub
 * por encima del recorrido: el diálogo nativo (`showModal()`) dejaría el
 * recorrido muerto, porque el *top layer* pone inerte el resto del
 * documento.
 *
 * Abre **el recorrido de la pantalla en la que está la persona**; si esa
 * pantalla no tiene ninguno, abre el hub con todos.
 */
export function TourHelpFab({ className }: TourHelpFabProps) {
  const { openCurrentScreenHelp } = useTour();
  const { t } = useLocale();

  return (
    <IconButton
      icon="help-circle"
      shape="circle"
      variant="secondary"
      size="md"
      iconSize="md"
      aria-label={t.tour.hub.title}
      title={t.tour.hub.title}
      onClick={openCurrentScreenHelp}
      className={
        className ??
        "fixed right-4 bottom-4 z-40 opacity-70 shadow-sm transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:right-6 sm:bottom-6"
      }
      data-tour="help-fab"
      data-testid="tour-help-button"
    />
  );
}

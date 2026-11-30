"use client";

import { IconButton } from "@/components/ui";
import { useLocale } from "@/i18n";
import { useTour } from "./tour-engine";

export interface TourHelpButtonProps {
  className?: string;
}

/**
 * El botón de ayuda: abre el hub con todos los recorridos.
 *
 * Vive en la cabecera (junto al glosario y al perfil) para que el tutorial
 * esté siempre a un clic, sin tener que acordarse de dónde estaba.
 */
export function TourHelpButton({ className }: TourHelpButtonProps) {
  const { openHub } = useTour();
  const { t } = useLocale();

  return (
    <IconButton
      icon="help-circle"
      variant="ghost"
      size="xs"
      iconSize="md"
      aria-label={t.tour.hub.title}
      title={t.tour.hub.title}
      onClick={openHub}
      className={className ?? "px-2"}
      data-tour="header-help"
      data-testid="tour-help-button"
    />
  );
}

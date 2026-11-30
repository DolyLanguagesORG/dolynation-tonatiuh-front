"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button, Icon, type IconName, Text } from "@/components/ui";
import { useLocale } from "@/i18n";
import { readingsService } from "@/lib";
import { type ReadingDto } from "@/lib/api-contracts";
import { useTour } from "./tour-engine";
import { TourDialog, type TourDialogHandle } from "./tour-dialog";
import { type TourId } from "./tour-types";

export interface TourHubDialogProps {
  open: boolean;
  onClose: () => void;
}

/** El icono que acompaña a cada recorrido en el hub. */
const TOUR_ICONS: Record<TourId, IconName> = {
  basics: "home",
  generate: "sparkles",
  readings: "list-checks",
  read: "book-open",
  profile: "settings",
  glossary: "bookmark",
};

/**
 * El hub de ayuda: la lista de todos los recorridos.
 *
 * Es la puerta de entrada única. Se abre desde el botón `?` de la cabecera y
 * desde la tarjeta de ayuda del perfil, y sirve para repetir cualquier
 * recorrido las veces que haga falta.
 *
 * Los títulos y los resúmenes **no** se escriben aquí: son los de cada
 * recorrido (`tour-definitions.ts`), que ya salen traducidos del diccionario.
 */
export function TourHubDialog({ open, onClose }: TourHubDialogProps) {
  const { tours, activeTour, requestTour, hasSeen } = useTour();
  const { t } = useLocale();
  const router = useRouter();
  const dialogRef = useRef<TourDialogHandle>(null);
  const [readings, setReadings] = useState<ReadingDto[] | null>(null);

  // Las lecturas del usuario: el recorrido de "leer" necesita una lectura
  // concreta sobre la que trabajar.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void Promise.all([
      readingsService.listPending(),
      readingsService.listCompleted(),
    ])
      .then(([pending, completed]) => {
        if (cancelled) return;
        setReadings([...(pending.data ?? []), ...(completed.data ?? [])]);
      })
      .catch(() => {
        if (cancelled) return;
        setReadings([]);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const startTour = (tourId: TourId, route: string): void => {
    // El diálogo se cierra **antes** de arrancar: mientras un `<dialog>`
    // nativo está abierto (`showModal()`), el resto del documento queda
    // inerte y los botones del recorrido no funcionarían.
    dialogRef.current?.close();
    onClose();

    if (route.startsWith("/readings/")) {
      const reading = readings?.[0];
      if (!reading) return;
      requestTour(tourId);
      router.push(`/readings/${reading.id}`);
      return;
    }

    requestTour(tourId);
  };

  return (
    <TourDialog
      ref={dialogRef}
      open={open}
      onClose={onClose}
      title={t.tour.hub.title}
      description={t.tour.hub.description}
      closeLabel={t.tour.common.close}
    >
      <ul className="flex flex-col gap-2.5">
        {tours.map((tour) => {
          const needsReading = tour.id === "read";
          const hasNoReading =
            needsReading && readings !== null && readings.length === 0;
          const isRunning = activeTour?.id === tour.id;

          return (
            <li key={tour.id}>
              <div className="flex flex-col gap-3 rounded-base border border-default bg-neutral-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2 font-serif text-sm font-bold text-ink">
                    <Icon name={TOUR_ICONS[tour.id]} size="sm" className="shrink-0" />
                    {tour.title}
                  </span>
                  <Text variant="small" tone="muted">
                    {hasNoReading ? t.tour.hub.needsReading : tour.summary}
                  </Text>
                </div>
                <Button
                  variant={isRunning ? "ghost" : "secondary"}
                  size="xs"
                  disabled={hasNoReading}
                  className="shrink-0 normal-case tracking-normal"
                  onClick={() => startTour(tour.id, tour.route)}
                >
                  {isRunning
                    ? t.tour.hub.inProgress
                    : hasNoReading
                      ? t.tour.hub.needsReadingAction
                      : t.tour.hub.start}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <Text variant="caption" tone="muted">
        {hasSeen("basics")
          ? t.tour.hub.footnoteSeen
          : t.tour.hub.footnoteNew}
      </Text>
    </TourDialog>
  );
}

"use client";

import { type ReactNode, useMemo } from "react";

import { useAuth } from "@/context";
import { useLocale } from "@/i18n";
import { buildTourDefinitions } from "./tour-definitions";
import { TourProvider } from "./tour-engine";
import { TourOverlay } from "./tour-overlay";

export interface TourRootProps {
  children: ReactNode;
}

/**
 * Monta el motor de recorridos en la app.
 *
 * Aquí se conecta todo: el diccionario (los textos), el estado de la cuenta
 * (lo que ya sabe el usuario) y los recorridos (`tour-definitions.ts`).
 */
export function TourRoot({ children }: TourRootProps) {
  const { t } = useLocale();
  const { onboarding } = useAuth();

  const tours = useMemo(() => buildTourDefinitions(t), [t]);

  return (
    <TourProvider
      tours={tours}
      initialRunContext={{
        isOnboardingComplete: onboarding.isOnboardingComplete,
      }}
    >
      {children}
      <TourOverlay />
    </TourProvider>
  );
}

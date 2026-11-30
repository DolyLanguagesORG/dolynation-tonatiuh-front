"use client";

import { type ReactNode, useMemo } from "react";

import { useAuth } from "@/context";
import { useLocale } from "@/i18n";
import { buildTourDefinitions } from "./tour-definitions";
import { TourProvider, useTour } from "./tour-engine";
import { TourAutoStart } from "./tour-auto-start";
import { TourHubDialog } from "./tour-hub-dialog";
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
      <TourHost />
    </TourProvider>
  );
}

/**
 * El hub de ayuda y el recorrido de bienvenida.
 *
 * Viven dentro del proveedor (necesitan su estado) pero fuera del contenido
 * de la app: el motor pone `inert` en el contenedor de la app mientras un
 * recorrido corre, y el hub tiene que seguir siendo interactivo.
 */
function TourHost() {
  const { isHubOpen, closeHub } = useTour();

  return (
    <>
      <TourHubDialog open={isHubOpen} onClose={closeHub} />
      <TourAutoStart />
    </>
  );
}

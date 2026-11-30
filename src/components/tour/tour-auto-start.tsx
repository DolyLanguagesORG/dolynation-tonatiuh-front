"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/context";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import { useTour } from "./tour-engine";
import { TourWelcomeDialog } from "./tour-welcome-dialog";

/**
 * El recorrido de bienvenida, la primera vez.
 *
 * Aparece cuando la cuenta ya está lista (plan, idiomas y categorías) y
 * cuando el recorrido de primeros pasos no se ha visto todavía. Si la
 * persona lo salta, no vuelve a aparecer.
 *
 * La memoria de lo visto vive en el navegador (`localStorage`), así que el
 * diálogo solo se decide **en el cliente**: durante el render del servidor
 * no se sabe si ya se hizo el recorrido, y decidirlo allí desajustaría la
 * hidratación.
 */
export function TourAutoStart() {
  const { isAuthenticated, onboarding } = useAuth();
  const { hasSeen, start, dismiss } = useTour();
  const isHydrated = useIsHydrated();
  const pathname = usePathname();
  const [isClosed, setIsClosed] = useState(false);

  const isReady =
    isHydrated &&
    isAuthenticated &&
    onboarding.isOnboardingComplete &&
    // Solo en el inicio: es el momento de "entrar en la app". Si saliera en
    // cualquier pantalla, acompañaría a la persona a todas partes.
    pathname === "/" &&
    !hasSeen("basics");

  const isOpen = isReady && !isClosed;

  if (!isOpen) return null;

  return (
    <TourWelcomeDialog
      open={isOpen}
      onDismiss={() => {
        setIsClosed(true);
        dismiss("basics");
      }}
      onStart={() => {
        setIsClosed(true);
        start("basics");
      }}
    />
  );
}

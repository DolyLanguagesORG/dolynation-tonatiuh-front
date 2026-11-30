"use client";

import { useSyncExternalStore } from "react";

/** No hace nada: el valor no cambia nunca. */
function subscribe(): () => void {
  return () => {};
}

/**
 * `true` cuando el componente ya se ha montado en el cliente.
 *
 * Sirve para lo que **solo** existe en el navegador (el `localStorage`, por
 * ejemplo): durante el render del servidor, el valor es `false`, así que no
 * se puede desajustar la hidratación.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

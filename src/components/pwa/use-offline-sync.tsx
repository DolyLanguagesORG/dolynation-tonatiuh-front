"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect } from "react";

import { useAuth } from "@/context";
import { sendOfflineOperation, syncPendingOperations } from "@/lib/offline";

/**
 * Vacía la cola de operaciones pendientes cuando vuelve la red y mantiene
 * en caché las páginas navegadas mientras el usuario tiene conexión.
 */
export function useOfflineSync(): void {
  const { user } = useAuth();
  const pathname = usePathname();
  const userId = user?.id ?? "me";

  const sincronizar = useCallback(async () => {
    if (typeof window === "undefined") return;

    try {
      await syncPendingOperations({ send: sendOfflineOperation, userId });
    } catch {
      // Si la sincronización falla, la cola sigue intacta para reintentarse después.
    }
  }, [userId]);

  useEffect(() => {
    void sincronizar();

    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const handleOnline = () => {
      void sincronizar();
    };
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, [sincronizar]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      navigator.onLine === false
    ) {
      return;
    }
    navigator.serviceWorker.ready
      .then((registro) => {
        registro.active?.postMessage({
          type: "DOLY_CACHE_PAGE",
          url: window.location.href,
        });
      })
      .catch(() => {
        // Sin service worker: la app sigue funcionando sin modo offline.
      });
  }, [pathname]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      navigator.onLine === false
    ) {
      return;
    }
    navigator.serviceWorker.ready
      .then((registro) => {
        registro.active?.postMessage({
          type: "DOLY_CACHE_PAGE",
          url: new URL("/offline", window.location.origin).toString(),
        });
      })
      .catch(() => {
        // El calentamiento de /offline es mejor esfuerzo.
      });
  }, []);
}

/**
 * El sincronizador montado globalmente para vaciar la cola offline.
 */
export function OfflineSync(): null {
  useOfflineSync();
  return null;
}

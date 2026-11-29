"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect } from "react";

import { useAuth } from "@/context";
import { sendOfflineOperation, syncPendingOperations } from "@/lib/offline";

const PUBLIC_STATIC_EXT_RE =
  /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest)$/;

/**
 * Recolecta las URLs de chunks `/_next/static/` y assets estáticos cargados por
 * el navegador (incluidos chunks dinámicos importados tras el primer pintado).
 */
function collectLoadedStaticAssetUrls(): string[] {
  if (
    typeof window === "undefined" ||
    typeof performance === "undefined" ||
    typeof performance.getEntriesByType !== "function"
  ) {
    return [];
  }

  const urls = new Set<string>();
  const origin = window.location.origin;
  for (const entry of performance.getEntriesByType("resource")) {
    try {
      const parsed = new URL(entry.name, origin);
      if (parsed.origin !== origin) continue;
      if (
        parsed.pathname.startsWith("/_next/static/") ||
        PUBLIC_STATIC_EXT_RE.test(parsed.pathname)
      ) {
        urls.add(parsed.toString());
      }
    } catch {
      // Ignorar entradas de rendimiento malformadas.
    }
  }
  return Array.from(urls);
}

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

    let cancelled = false;
    let sweepTimer: number | null = null;

    navigator.serviceWorker.ready
      .then((registro) => {
        if (cancelled) return;
        registro.active?.postMessage({
          type: "DOLY_CACHE_PAGE",
          url: window.location.href,
        });
        const initialAssets = collectLoadedStaticAssetUrls();
        if (initialAssets.length > 0) {
          registro.active?.postMessage({
            type: "DOLY_CACHE_ASSETS",
            urls: initialAssets,
          });
        }

        // Barrido diferido para capturar chunks cargados por `import()` asíncrono
        // tras la hidratación inicial (ej. hmr-client en desarrollo).
        sweepTimer = window.setTimeout(() => {
          if (cancelled || navigator.onLine === false) return;
          const lateAssets = collectLoadedStaticAssetUrls();
          if (lateAssets.length > 0) {
            registro.active?.postMessage({
              type: "DOLY_CACHE_ASSETS",
              urls: lateAssets,
            });
          }
        }, 1500);
      })
      .catch(() => {
        // Sin service worker: la app sigue funcionando sin modo offline.
      });

    return () => {
      cancelled = true;
      if (sweepTimer !== null) {
        window.clearTimeout(sweepTimer);
      }
    };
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

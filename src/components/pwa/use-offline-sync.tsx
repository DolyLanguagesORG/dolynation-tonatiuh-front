"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

import { useAuth } from "@/context";
import { useToast } from "@/context/toast-context";
import { formatCountMessage, formatMessage, useLocale } from "@/i18n";
import {
  explanationResultToGlossaryEntry,
  isOfflineGlossaryEnabled,
  notifyOfflineSynced,
  sendOfflineOperation,
  syncPendingOperations,
  type SyncedOperationOutcome,
  updateOfflineReadingData,
  upsertOfflineReadingExplanation,
  warmOfflineWorkerPages,
} from "@/lib/offline";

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
 * Vacía la cola de operaciones pendientes cuando vuelve la red, actualiza
 * IndexedDB y la caché del Service Worker, y muestra avisos globales con acceso
 * directo a los resultados o al glosario.
 */
export function useOfflineSync(): void {
  const { user, isAuthenticated, reloadAccountState } = useAuth();
  const { t } = useLocale();
  const toast = useToast();
  const pathname = usePathname();
  const userId = user?.id ?? "me";
  const isSyncingRef = useRef(false);

  const dictionaryRef = useRef(t);
  useEffect(() => {
    dictionaryRef.current = t;
  }, [t]);

  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const reloadAccountStateRef = useRef(reloadAccountState);
  useEffect(() => {
    reloadAccountStateRef.current = reloadAccountState;
  }, [reloadAccountState]);

  const sincronizar = useCallback(async () => {
    if (
      typeof window === "undefined" ||
      !isAuthenticated ||
      navigator.onLine === false ||
      isSyncingRef.current
    ) {
      return;
    }

    isSyncingRef.current = true;
    try {
      const result = await syncPendingOperations<SyncedOperationOutcome>({
        send: sendOfflineOperation,
        userId,
      });

      if (result.synced === 0) {
        return;
      }

      const dict = dictionaryRef.current;
      const readingIds = new Set<number>();
      const evaluatedReadingIds: number[] = [];
      let syncedExplanations = 0;
      let syncedGlossary = 0;
      const pagesToWarm: string[] = [];

      for (const { item, result: outcome } of result.outcomes) {
        if (!outcome) continue;
        readingIds.add(item.readingId);

        if (outcome.type === "evaluate") {
          const evalData = outcome.evaluation;
          const updatedReading = evalData?.reading ?? null;
          if (updatedReading) {
            await updateOfflineReadingData({ reading: updatedReading, userId });
          }
          evaluatedReadingIds.push(item.readingId);
          pagesToWarm.push(
            `/readings/${item.readingId}`,
            `/readings/${item.readingId}/result`,
            "/readings",
            "/",
          );

          const readingTitle =
            updatedReading?.title?.trim() || `#${item.readingId}`;
          const finalScore = evalData?.score ?? updatedReading?.score ?? null;
          const message =
            typeof finalScore === "number"
              ? formatMessage(dict.offline.syncEvaluatedMessage, {
                  title: readingTitle,
                  score: String(finalScore),
                })
              : formatMessage(dict.offline.syncEvaluatedNoScoreMessage, {
                  title: readingTitle,
                });

          toastRef.current.success(message, {
            title: dict.offline.syncEvaluatedTitle,
            durationMs: 9000,
            action: {
              label: dict.offline.viewResultAction,
              href: `/readings/${item.readingId}/result`,
            },
          });
          continue;
        }

        if (outcome.type === "explanation") {
          const explanation = outcome.explanation;
          if (explanation && explanation.reading) {
            const contextSentence =
              typeof item.payload.context === "string"
                ? item.payload.context
                : null;
            const entry = explanationResultToGlossaryEntry(
              explanation,
              contextSentence,
            );
            if (entry) {
              await upsertOfflineReadingExplanation({
                readingId: item.readingId,
                userId,
                entry,
              });
            }
          }
          syncedExplanations += 1;
          pagesToWarm.push(`/readings/${item.readingId}`);
          continue;
        }

        if (outcome.type === "glossary") {
          if (outcome.entry) {
            await upsertOfflineReadingExplanation({
              readingId: item.readingId,
              userId,
              entry: outcome.entry,
            });
          }
          syncedGlossary += 1;
        }
      }

      if (syncedExplanations > 0) {
        pagesToWarm.push("/glossary");
        toastRef.current.success(
          formatCountMessage(
            dict.offline.syncExplanationsOne,
            dict.offline.syncExplanationsMany,
            syncedExplanations,
          ),
          {
            title: dict.offline.syncExplanationsTitle,
            durationMs: 9000,
            action: {
              label: dict.offline.reviewGlossaryAction,
              href: "/glossary?scope=all",
            },
          },
        );
      } else if (syncedGlossary > 0 && evaluatedReadingIds.length === 0) {
        toastRef.current.success(dict.offline.syncGlossarySavedMessage, {
          durationMs: 5000,
        });
      }

      if (evaluatedReadingIds.length > 0) {
        void reloadAccountStateRef.current?.().catch(() => undefined);
      }

      if (isOfflineGlossaryEnabled(userId)) {
        pagesToWarm.push("/glossary");
      }

      if (pagesToWarm.length > 0) {
        void warmOfflineWorkerPages(pagesToWarm);
      }

      notifyOfflineSynced({
        readingIds: Array.from(readingIds),
        evaluatedReadingIds,
        syncedExplanations,
        syncedGlossary,
      });
    } catch {
      // Si la sincronización falla, la cola sigue intacta para reintentarse después.
    } finally {
      isSyncingRef.current = false;
    }
  }, [isAuthenticated, userId]);

  useEffect(() => {
    void sincronizar();

    if (typeof window === "undefined") {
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
        // tras la hidratación inicial.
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

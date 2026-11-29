import type {
  ExplanationResultDto,
  GlossaryEntryDto,
} from "@/lib/api-contracts";
import { ApiClientError } from "@/lib/api-errors";

const SW_CACHE_ACK_TIMEOUT_MS = 8_000;

/** Evento del navegador emitido cuando cambian las lecturas, glosario o cola offline. */
export const OFFLINE_CHANGED_EVENT = "doly:offline-changed";

/** Evento del navegador emitido al concluir una sincronizacion de operaciones pendientes. */
export const OFFLINE_SYNCED_EVENT = "doly:offline-synced";

export interface OfflineSyncedEventDetail {
  readingIds: number[];
  evaluatedReadingIds: number[];
  syncedExplanations: number;
  syncedGlossary: number;
}

/** Normaliza una palabra o frase para detectar duplicados en cola y cache local. */
export function normalizeLookupWord(word: string): string {
  return word.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Convierte un `ExplanationResultDto` devuelto por `/explanations` en un `GlossaryEntryDto`
 * reutilizable para la vista del glosario y el almacenamiento offline.
 */
export function explanationResultToGlossaryEntry(
  result: ExplanationResultDto,
  contextSentence: string | null,
): GlossaryEntryDto | null {
  if (typeof result.id !== "number") return null;
  const now = new Date().toISOString();
  const normalizedWord = normalizeLookupWord(result.word);
  return {
    id: result.id,
    readingId: result.reading.id,
    readingTitle: result.reading.title,
    readingAvailable: result.reading.deletedAt === null,
    word: result.word,
    normalizedWord,
    entryType: result.entryType,
    language: result.language,
    difficulty: result.difficulty,
    context: contextSentence,
    literalMeaning: result.literalMeaning,
    explanation: result.explanation,
    wordBreakdown: result.wordBreakdown,
    otherWaysToSay: result.otherWaysToSay,
    otherContexts: result.otherContexts,
    isSaved: result.isSaved,
    savedAt: result.isSaved ? now : null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Detecta si un error HTTP corresponde a falta de conectividad o red inaccesible. */
export function isOfflineConnectivityFailure(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) {
    return false;
  }
  return (
    error.isConnectivityError ||
    error.status === 0 ||
    error.code === "NETWORK_ERROR"
  );
}

/** Envía una lista de rutas del mismo origen al Service Worker para cachearlas en `doly-pages`. */
export async function warmOfflineWorkerPages(
  paths: readonly string[],
  awaitAck = false,
): Promise<void> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    navigator.onLine === false
  ) {
    return;
  }

  try {
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) =>
        window.setTimeout(() => resolve(null), SW_CACHE_ACK_TIMEOUT_MS),
      ),
    ]);
    const worker = registration?.active;
    if (!worker) {
      return;
    }

    const origin = window.location.origin;
    const uniqueUrls = Array.from(
      new Set(paths.map((path) => new URL(path, origin).toString())),
    );

    if (!awaitAck || typeof MessageChannel === "undefined") {
      for (const url of uniqueUrls) {
        worker.postMessage({ type: "DOLY_CACHE_PAGE", url });
      }
      return;
    }

    await Promise.all(
      uniqueUrls.map(
        (url) =>
          new Promise<void>((resolve) => {
            const channel = new MessageChannel();
            const timer = window.setTimeout(() => {
              channel.port1.onmessage = null;
              resolve();
            }, SW_CACHE_ACK_TIMEOUT_MS);

            channel.port1.onmessage = () => {
              window.clearTimeout(timer);
              resolve();
            };

            try {
              worker.postMessage({ type: "DOLY_CACHE_PAGE", url }, [
                channel.port2,
              ]);
            } catch {
              window.clearTimeout(timer);
              resolve();
            }
          }),
      ),
    );
  } catch {
    // El calentamiento de rutas en SW es mejor esfuerzo.
  }
}

/** Notifica a los componentes activos que cambio el almacenamiento local o la cola. */
export function notifyOfflineStoreChanged(): void {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") {
    return;
  }
  window.dispatchEvent(new CustomEvent(OFFLINE_CHANGED_EVENT));
}

/** Notifica a los hooks activos que se sincronizaron operaciones pendientes con el servidor. */
export function notifyOfflineSynced(detail: OfflineSyncedEventDetail): void {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") {
    return;
  }
  window.dispatchEvent(new CustomEvent(OFFLINE_SYNCED_EVENT, { detail }));
}

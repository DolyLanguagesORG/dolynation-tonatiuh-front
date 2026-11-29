"use client";

import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/context";
import {
  getReadingFlowDictionary,
  resolveReadingLanguage,
  useLocale,
} from "@/i18n";
import {
  ApiClientError,
  countWords,
  extractSalientVocabulary,
  type ReadingDto,
  readingsService,
} from "@/lib";
import {
  getOfflineReading,
  isOfflineConnectivityFailure,
  OFFLINE_SYNCED_EVENT,
  type OfflineSyncedEventDetail,
  updateOfflineReadingData,
} from "@/lib/offline";

/**
 * Hook de datos y métricas derivadas para la vista de Resultado (`/readings/[id]/result`).
 * Conserva respaldo en IndexedDB para consultar calificaciones y retroalimentación sin red.
 */
export function useEvaluationResult(rawId: string) {
  const { locale } = useLocale();
  const { user, isAuthenticated } = useAuth();

  const readingId = Number(rawId);
  const isValidId = Number.isInteger(readingId) && readingId > 0;
  const userId = user?.id ?? "me";

  const [reading, setReading] = useState<ReadingDto | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const readingLanguage = resolveReadingLanguage(reading?.language, locale);
  const flowT = useMemo(
    () => getReadingFlowDictionary(readingLanguage),
    [readingLanguage],
  );

  useEffect(() => {
    if (typeof window === "undefined" || !isValidId) {
      return;
    }
    const handleSynced = (event: Event) => {
      const custom = event as CustomEvent<OfflineSyncedEventDetail>;
      if (custom.detail?.readingIds?.includes(readingId)) {
        setRefreshNonce((prev) => prev + 1);
      }
    };
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => {
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    };
  }, [isValidId, readingId]);

  const fetchKey =
    isAuthenticated && isValidId
      ? `${userId}-result-${readingId}-${refreshNonce}`
      : null;
  const isLoading = Boolean(fetchKey && loadedKey !== fetchKey);

  useEffect(() => {
    if (!fetchKey) return;

    let cancelled = false;

    readingsService
      .getById(readingId)
      .then((res) => {
        if (cancelled) return;
        const nextReading = res.data ?? null;
        setReading(nextReading);
        setErrorMessage(null);
        setIsOffline(false);
        if (nextReading) {
          void updateOfflineReadingData({
            reading: nextReading,
            userId,
          });
        }
      })
      .catch(async (err: unknown) => {
        if (cancelled) return;

        if (isOfflineConnectivityFailure(err)) {
          const local = await getOfflineReading(readingId, userId);
          if (!cancelled && local) {
            setReading(local.reading);
            setErrorMessage(null);
            setIsOffline(true);
            return;
          }
        }

        setReading(null);
        setIsOffline(false);
        setErrorMessage(
          err instanceof ApiClientError
            ? err.getUserMessage(locale)
            : getReadingFlowDictionary(locale).readings.errors.loadResultFailed,
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedKey(fetchKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, locale, readingId, userId]);

  const metrics = useMemo(() => {
    if (!reading) {
      return {
        isEvaluated: false,
        score: 0,
        passed: false,
        responseWordCount: 0,
        responseTargetPct: 0,
        keyTerms: [] as { term: string; usedInResponse: boolean }[],
        matchedCount: 0,
        lexicalCoveragePct: 0,
      };
    }

    const isEvaluated = typeof reading.score === "number";
    const score = reading.score ?? 0;
    const passed = Boolean(reading.passed);
    const userResponse = reading.userResponse ?? "";
    const normalizedResponse = userResponse.toLowerCase();
    const responseWordCount = countWords(userResponse);
    const responseTargetPct = Math.min(
      100,
      Math.round((responseWordCount / 100) * 100),
    );

    const extracted = extractSalientVocabulary(reading.content, 6);
    const keyTerms = extracted.map((term) => ({
      term,
      usedInResponse: normalizedResponse.includes(term.toLowerCase()),
    }));

    const matchedCount = keyTerms.filter((t) => t.usedInResponse).length;
    const lexicalCoveragePct =
      keyTerms.length > 0
        ? Math.round((matchedCount / keyTerms.length) * 100)
        : 0;

    return {
      isEvaluated,
      score,
      passed,
      responseWordCount,
      responseTargetPct,
      keyTerms,
      matchedCount,
      lexicalCoveragePct,
    };
  }, [reading]);

  return {
    readingId,
    isValidId,
    isLoading,
    reading,
    readingLanguage,
    flowT,
    errorMessage,
    isOffline,
    ...metrics,
  };
}

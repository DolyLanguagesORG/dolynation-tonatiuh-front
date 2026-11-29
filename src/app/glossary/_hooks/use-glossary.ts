"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { buildGlossaryLanguagePlanContext } from "@/app/glossary/_hooks/glossary-language-filter";
import { useAuth } from "@/context";
import { useToast } from "@/context/toast-context";
import { useLocale } from "@/i18n";
import {
  ApiClientError,
  type ExplanationEntryType,
  type GlossaryEntryDto,
  getSpeechLocale,
  readingsService,
  type TargetLanguageCode,
} from "@/lib";
import {
  clearOfflineGlossary,
  enqueueOperation,
  isOfflineConnectivityFailure,
  isOfflineGlossaryEnabled,
  listOfflineGlossary,
  listOfflineReadings,
  listPendingOperations,
  OFFLINE_CHANGED_EVENT,
  OFFLINE_SYNCED_EVENT,
  saveOfflineGlossary,
  upsertOfflineReadingExplanation,
  warmOfflineWorkerPages,
} from "@/lib/offline";

export type GlossaryEntryTypeFilter = "all" | ExplanationEntryType;
export type GlossaryLanguageFilter = "all" | TargetLanguageCode;
export type GlossaryScopeFilter = "saved" | "all";

/**
 * Hook de datos, filtros y acciones para la vista `/glossary`.
 * Soporta descarga opt-in en IndexedDB, estudio y favoritos sin red, y aviso de
 * palabras en cola esperando análisis IA.
 */
export function useGlossary() {
  const { locale, t } = useLocale();
  const { user, subscription, languagesSettings, isAuthenticated } = useAuth();
  const toast = useToast();
  const userId = user?.id ?? "me";

  const [entries, setEntries] = useState<GlossaryEntryDto[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isSavedOffline, setIsSavedOffline] = useState(false);
  const [isSavingOffline, setIsSavingOffline] = useState(false);
  const [pendingWordsCount, setPendingWordsCount] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [scopeFilter, setScopeFilter] = useState<GlossaryScopeFilter>("saved");
  const [typeFilter, setTypeFilter] = useState<GlossaryEntryTypeFilter>("all");
  const [languageFilter, setLanguageFilter] =
    useState<GlossaryLanguageFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadPendingWordsCount = useCallback(async () => {
    const items = await listPendingOperations(userId);
    return items.filter((item) => item.type === "explanation").length;
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") {
      return;
    }

    let active = true;
    const syncQueueCount = () => {
      void loadPendingWordsCount().then((count) => {
        if (!active) return;
        setPendingWordsCount((prev) => (prev === count ? prev : count));
      });
    };
    const handleSynced = () => {
      syncQueueCount();
      setRefreshNonce((prev) => prev + 1);
    };

    syncQueueCount();
    window.addEventListener(OFFLINE_CHANGED_EVENT, syncQueueCount);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_CHANGED_EVENT, syncQueueCount);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    };
  }, [isAuthenticated, loadPendingWordsCount]);

  const fetchKey = isAuthenticated
    ? `${userId}-glossary-${refreshNonce}`
    : null;
  const isLoading = Boolean(fetchKey && loadedKey !== fetchKey);

  useEffect(() => {
    if (!fetchKey) return;
    let cancelled = false;

    const requestedAllScope =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("scope") === "all";

    readingsService
      .getGlossary()
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setEntries(rows);
        setIsOffline(false);
        setErrorMessage(null);
        // Si el usuario aún no ha marcado favoritos pero ya tiene consultas
        // (o llega desde la notificación de palabras analizadas), mostrar todas.
        if (requestedAllScope || (rows.length > 0 && !rows.some((item) => item.isSaved))) {
          setScopeFilter("all");
        }
        if (isOfflineGlossaryEnabled(userId)) {
          void saveOfflineGlossary({ entries: rows, userId, replace: true });
          setIsSavedOffline(true);
        } else {
          void listOfflineGlossary(userId).then((cached) => {
            if (!cancelled) {
              setIsSavedOffline(cached.length > 0);
            }
          });
        }
      })
      .catch(async (err: unknown) => {
        if (cancelled) return;

        if (isOfflineConnectivityFailure(err)) {
          const [glossaryLocal, readingsLocal] = await Promise.all([
            listOfflineGlossary(userId),
            listOfflineReadings(userId),
          ]);
          if (cancelled) return;

          const deduped = new Map<number, GlossaryEntryDto>();
          for (const item of glossaryLocal) {
            deduped.set(item.id, item);
          }
          for (const reading of readingsLocal) {
            for (const item of reading.explanations) {
              if (!deduped.has(item.id)) {
                deduped.set(item.id, item);
              }
            }
          }

          const merged = Array.from(deduped.values()).sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
          const hasLocalCopy =
            merged.length > 0 || isOfflineGlossaryEnabled(userId);

          setIsOffline(true);
          setIsSavedOffline(hasLocalCopy);
          setErrorMessage(null);
          setEntries(merged);
          if (
            requestedAllScope ||
            (merged.length > 0 && !merged.some((item) => item.isSaved))
          ) {
            setScopeFilter("all");
          }
          return;
        }

        setEntries([]);
        setIsOffline(false);
        setErrorMessage(
          err instanceof ApiClientError
            ? err.getUserMessage(locale)
            : t.glossary.loadErrorFallback,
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
  }, [fetchKey, locale, t, userId]);

  const scopedEntries = useMemo(
    () =>
      scopeFilter === "saved" ? entries.filter((e) => e.isSaved) : entries,
    [entries, scopeFilter],
  );

  const languagePlan = useMemo(
    () =>
      buildGlossaryLanguagePlanContext({
        entries,
        scopedEntries,
        tier: subscription?.tier ?? user?.subscriptionTier,
        planMaxLanguages: subscription?.plan?.maxLanguages,
        languagesSettings,
      }),
    [
      entries,
      languagesSettings,
      scopedEntries,
      subscription?.plan?.maxLanguages,
      subscription?.tier,
      user?.subscriptionTier,
    ],
  );

  const effectiveLanguageFilter: GlossaryLanguageFilter = useMemo(() => {
    if (languageFilter === "all") return "all";
    const stillVisible = languagePlan.options.some(
      (opt) => opt.language === languageFilter,
    );
    return stillVisible ? languageFilter : "all";
  }, [languageFilter, languagePlan.options]);

  const counts = useMemo(() => {
    const languageScoped =
      effectiveLanguageFilter === "all"
        ? scopedEntries
        : scopedEntries.filter((e) => e.language === effectiveLanguageFilter);

    return {
      totalEntries: entries.length,
      savedCount: entries.filter((e) => e.isSaved).length,
      allLanguagesScopedTotal: scopedEntries.length,
      scopedTotal: languageScoped.length,
      scopedWords: languageScoped.filter((e) => e.entryType === "word").length,
      scopedPhrases: languageScoped.filter((e) => e.entryType === "phrase")
        .length,
    };
  }, [effectiveLanguageFilter, entries, scopedEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedEntries.filter((entry) => {
      if (typeFilter !== "all" && entry.entryType !== typeFilter) return false;
      if (
        effectiveLanguageFilter !== "all" &&
        entry.language !== effectiveLanguageFilter
      )
        return false;
      if (!q) return true;
      return (
        entry.word.toLowerCase().includes(q) ||
        entry.explanation.toLowerCase().includes(q) ||
        (entry.literalMeaning?.toLowerCase().includes(q) ?? false) ||
        (entry.context?.toLowerCase().includes(q) ?? false) ||
        entry.readingTitle.toLowerCase().includes(q)
      );
    });
  }, [
    effectiveLanguageFilter,
    scopedEntries,
    searchQuery,
    typeFilter,
  ]);

  const saveForOffline = useCallback(async (): Promise<boolean> => {
    setIsSavingOffline(true);
    try {
      const saved = await saveOfflineGlossary({
        entries,
        userId,
        replace: true,
      });
      if (!saved) {
        return false;
      }
      void warmOfflineWorkerPages(["/", "/readings", "/offline"], false);
      await warmOfflineWorkerPages(["/glossary"], true);
      setIsSavedOffline(true);
      return true;
    } finally {
      setIsSavingOffline(false);
    }
  }, [entries, userId]);

  const removeOfflineCopy = useCallback(async (): Promise<void> => {
    await clearOfflineGlossary(userId);
    setIsSavedOffline(false);
  }, [userId]);

  const toggleSave = useCallback(
    async (entry: GlossaryEntryDto) => {
      if (togglingId !== null) return;
      setTogglingId(entry.id);
      setErrorMessage(null);

      const nextSaved = !entry.isSaved;
      const applyOfflineToggle = async (): Promise<void> => {
        const now = new Date().toISOString();
        const optimistic: GlossaryEntryDto = {
          ...entry,
          isSaved: nextSaved,
          savedAt: nextSaved ? now : null,
          updatedAt: now,
        };
        setEntries((prev) =>
          prev.map((item) => (item.id === entry.id ? optimistic : item)),
        );
        await upsertOfflineReadingExplanation({
          readingId: entry.readingId,
          userId,
          entry: optimistic,
        });
        await enqueueOperation({
          type: "glossary",
          readingId: entry.readingId,
          userId,
          payload: { explanationId: entry.id, isSaved: nextSaved },
        });
        toast.info(t.readings.glossaryToggleQueuedNotice);
      };

      try {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          await applyOfflineToggle();
          return;
        }
        const res = await readingsService.toggleGlossarySave(entry.id, {
          isSaved: nextSaved,
        });
        const updated = res.data;
        setEntries((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        if (isSavedOffline || isOfflineGlossaryEnabled(userId)) {
          void upsertOfflineReadingExplanation({
            readingId: updated.readingId,
            userId,
            entry: updated,
          });
        }
      } catch (err: unknown) {
        if (isOfflineConnectivityFailure(err)) {
          await applyOfflineToggle();
        } else {
          setErrorMessage(
            err instanceof ApiClientError
              ? err.getUserMessage(locale)
              : t.glossary.updateErrorFallback,
          );
        }
      } finally {
        setTogglingId(null);
      }
    },
    [
      isSavedOffline,
      locale,
      t.glossary.updateErrorFallback,
      t.readings.glossaryToggleQueuedNotice,
      toast,
      togglingId,
      userId,
    ],
  );

  const pronounceText = useCallback(
    (textToSpeak: string, language: TargetLanguageCode) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !textToSpeak.trim()
      ) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = getSpeechLocale(language);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    },
    [],
  );

  const resetFilters = useCallback(() => {
    setScopeFilter("all");
    setTypeFilter("all");
    setLanguageFilter("all");
    setSearchQuery("");
  }, []);

  const hasActiveFilters =
    typeFilter !== "all" ||
    effectiveLanguageFilter !== "all" ||
    searchQuery.trim().length > 0;

  return {
    isLoading,
    errorMessage,
    togglingId,
    isOffline,
    isSavedOffline,
    isSavingOffline,
    pendingWordsCount,
    saveForOffline,
    removeOfflineCopy,
    counts,
    languagePlan,
    filteredEntries,
    scopeFilter,
    typeFilter,
    languageFilter: effectiveLanguageFilter,
    searchQuery,
    hasActiveFilters,
    setScopeFilter,
    setTypeFilter,
    setLanguageFilter,
    setSearchQuery,
    resetFilters,
    toggleSave,
    pronounceText,
  };
}

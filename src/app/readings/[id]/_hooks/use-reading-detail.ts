"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/context";
import { useToast } from "@/context/toast-context";
import {
  getReadingFlowDictionary,
  resolveReadingLanguage,
  useLocale,
} from "@/i18n";
import {
  ApiClientError,
  cleanLookupSelection,
  type ExplanationResultDto,
  type GlossaryEntryDto,
  getSpeechLocale,
  type ReadingDto,
  readingsService,
} from "@/lib";
import {
  enqueueOperation,
  explanationResultToGlossaryEntry,
  getOfflineReading,
  isOfflineConnectivityFailure,
  listPendingOperations,
  normalizeLookupWord,
  OFFLINE_CHANGED_EVENT,
  OFFLINE_SYNCED_EVENT,
  type OfflineSyncedEventDetail,
  type OutboxItem,
  removeOfflineReading,
  removeOperation,
  saveOfflineReading,
  upsertOfflineReadingExplanation,
  warmOfflineWorkerPages,
} from "@/lib/offline";

export type ReadingDrawerTab = "explanation" | "glossary";

function toExplanationResult(
  entry: GlossaryEntryDto,
  reading: ReadingDto,
): ExplanationResultDto {
  return {
    id: entry.id,
    word: entry.word,
    entryType: entry.entryType,
    language: entry.language,
    difficulty: entry.difficulty,
    literalMeaning: entry.literalMeaning,
    explanation: entry.explanation,
    wordBreakdown: entry.wordBreakdown,
    otherWaysToSay: entry.otherWaysToSay,
    otherContexts: entry.otherContexts,
    isSaved: entry.isSaved,
    cached: true,
    reading,
  };
}

/**
 * Hook de datos e interactividad contextual para la vista de Lectura (`/readings/[id]`).
 * Conecta selección de palabras/oraciones, caché local, cola offline de palabras IA y glosario.
 */
export function useReadingDetail(rawId: string) {
  const { locale } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const readingId = Number(rawId);
  const isValidId = Number.isInteger(readingId) && readingId > 0;
  const userId = user?.id ?? "me";

  const [reading, setReading] = useState<ReadingDto | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isSavedOffline, setIsSavedOffline] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [fontScale, setFontScale] = useState<0 | 1 | 2>(1);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<ReadingDrawerTab>("glossary");
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedContext, setSelectedContext] = useState<string | null>(null);
  const [activeExplanation, setActiveExplanation] =
    useState<ExplanationResultDto | null>(null);
  const [consultedEntries, setConsultedEntries] = useState<GlossaryEntryDto[]>(
    [],
  );
  const [queuedWords, setQueuedWords] = useState<OutboxItem[]>([]);
  const [isSelectedWordQueued, setIsSelectedWordQueued] = useState(false);
  const [deepExplanation, setDeepExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [isSavingGlossary, setIsSavingGlossary] = useState(false);
  const [isDeepExplaining, setIsDeepExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const readingLanguage = resolveReadingLanguage(reading?.language, locale);
  const flowT = useMemo(
    () => getReadingFlowDictionary(readingLanguage),
    [readingLanguage],
  );

  const loadQueuedWords = useCallback(async () => {
    if (!isAuthenticated || !isValidId) {
      return [];
    }
    const items = await listPendingOperations(userId);
    return items.filter(
      (item) => item.type === "explanation" && item.readingId === readingId,
    );
  }, [isAuthenticated, isValidId, readingId, userId]);

  useEffect(() => {
    if (!isAuthenticated || !isValidId || typeof window === "undefined") {
      return;
    }

    let active = true;
    const syncQueuedWords = () => {
      void loadQueuedWords().then((matching) => {
        if (active) {
          setQueuedWords(matching);
        }
      });
    };
    const handleSynced = (event: Event) => {
      const custom = event as CustomEvent<OfflineSyncedEventDetail>;
      syncQueuedWords();
      if (custom.detail?.readingIds?.includes(readingId)) {
        setIsSelectedWordQueued(false);
        setRefreshNonce((prev) => prev + 1);
      }
    };

    syncQueuedWords();
    window.addEventListener(OFFLINE_CHANGED_EVENT, syncQueuedWords);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_CHANGED_EVENT, syncQueuedWords);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    };
  }, [isAuthenticated, isValidId, loadQueuedWords, readingId]);

  const fetchKey =
    isAuthenticated && isValidId
      ? `${userId}-reading-${readingId}-${refreshNonce}`
      : null;
  const isLoading = Boolean(fetchKey && loadedKey !== fetchKey);

  useEffect(() => {
    if (!fetchKey) return;

    let cancelled = false;

    Promise.all([
      readingsService.getById(readingId),
      readingsService.listExplanations(readingId).catch(() => null),
    ])
      .then(([readingRes, explanationsRes]) => {
        if (cancelled) return;
        const explanations = Array.isArray(explanationsRes?.data)
          ? explanationsRes.data
          : [];
        setReading(readingRes.data ?? null);
        setConsultedEntries(explanations);
        setErrorMessage(null);
        setIsOffline(false);

        if (readingRes.data) {
          const loadedReading = readingRes.data;
          void saveOfflineReading({
            reading: loadedReading,
            explanations,
            userId,
          }).then((saved) => {
            if (!cancelled && saved) {
              setIsSavedOffline(true);
              const nextActionRoute =
                loadedReading.status === "completed"
                  ? `/readings/${loadedReading.id}/result`
                  : `/readings/${loadedReading.id}/evaluate`;
              void warmOfflineWorkerPages(
                [
                  "/",
                  "/readings",
                  "/offline",
                  `/readings/${loadedReading.id}`,
                  nextActionRoute,
                ],
                false,
              );
            }
          });
        }
      })
      .catch(async (err: unknown) => {
        if (cancelled) return;

        if (isOfflineConnectivityFailure(err)) {
          const local = await getOfflineReading(readingId, userId);
          if (!cancelled && local) {
            setReading(local.reading);
            setConsultedEntries(local.explanations);
            setErrorMessage(null);
            setIsOffline(true);
            setIsSavedOffline(true);
            return;
          }
        }

        setReading(null);
        setConsultedEntries([]);
        setErrorMessage(
          err instanceof ApiClientError
            ? err.getUserMessage(locale)
            : getReadingFlowDictionary(locale).readings.errors.loadReadingFailed,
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

  const paragraphs = useMemo(() => {
    if (!reading?.content) return [];
    return reading.content
      .split(/\n{2,}/)
      .map((chunk) => chunk.trim())
      .filter(Boolean);
  }, [reading]);

  const savedTerms = useMemo(
    () =>
      consultedEntries
        .filter((entry) => entry.isSaved)
        .map((entry) => entry.word),
    [consultedEntries],
  );

  const selectWord = useCallback(
    async (
      rawSelection: string,
      sentenceContext?: string,
      forceRefresh = false,
    ) => {
      const cleaned = cleanLookupSelection(rawSelection);
      if (!cleaned || !isValidId) return;

      const normalized = normalizeLookupWord(cleaned);
      const trimmedContext = sentenceContext?.trim() || null;

      setIsDrawerOpen(true);
      setDrawerTab("explanation");
      setSelectedWord(cleaned);
      setSelectedContext(trimmedContext);
      setDeepExplanation(null);
      setExplainError(null);
      setIsSelectedWordQueued(false);

      if (!forceRefresh && reading) {
        const cachedLocal = consultedEntries.find(
          (entry) => normalizeLookupWord(entry.word) === normalized,
        );
        if (cachedLocal) {
          if (!trimmedContext && cachedLocal.context) {
            setSelectedContext(cachedLocal.context);
          }
          setActiveExplanation(toExplanationResult(cachedLocal, reading));
          setIsExplaining(false);
          return;
        }
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        await enqueueOperation({
          type: "explanation",
          readingId,
          userId,
          payload: { word: cleaned, context: trimmedContext },
        });
        setActiveExplanation(null);
        setIsSelectedWordQueued(true);
        setIsExplaining(false);
        setQueuedWords(await loadQueuedWords());
        return;
      }

      setActiveExplanation(null);
      setIsExplaining(true);

      try {
        const res = await readingsService.explain(readingId, {
          word: cleaned,
          context: trimmedContext || undefined,
          forceRefresh: forceRefresh || undefined,
        });
        const payload = res.data;
        setActiveExplanation(payload);
        setIsSelectedWordQueued(false);
        if (payload.reading) {
          setReading(payload.reading);
        }
        const entry = explanationResultToGlossaryEntry(payload, trimmedContext);
        if (entry) {
          setConsultedEntries((prev) => {
            const withoutSame = prev.filter(
              (item) => normalizeLookupWord(item.word) !== entry.normalizedWord,
            );
            return [entry, ...withoutSame];
          });
          void upsertOfflineReadingExplanation({
            readingId,
            userId,
            entry,
          });
        }
      } catch (err: unknown) {
        if (isOfflineConnectivityFailure(err)) {
          await enqueueOperation({
            type: "explanation",
            readingId,
            userId,
            payload: { word: cleaned, context: trimmedContext },
          });
          setActiveExplanation(null);
          setExplainError(null);
          setIsSelectedWordQueued(true);
          setQueuedWords(await loadQueuedWords());
        } else {
          setExplainError(
            err instanceof ApiClientError
              ? err.getUserMessage(readingLanguage)
              : flowT.readings.errors.explainFailed,
          );
        }
      } finally {
        setIsExplaining(false);
      }
    },
    [
      consultedEntries,
      flowT.readings.errors.explainFailed,
      isValidId,
      loadQueuedWords,
      reading,
      readingId,
      readingLanguage,
      userId,
    ],
  );

  const cancelQueuedWord = useCallback(
    async (operationId: string) => {
      const target = queuedWords.find((item) => item.id === operationId);
      await removeOperation(operationId);
      if (
        target &&
        selectedWord &&
        normalizeLookupWord(String(target.payload.word ?? "")) ===
          normalizeLookupWord(selectedWord)
      ) {
        setIsSelectedWordQueued(false);
      }
      setQueuedWords(await loadQueuedWords());
    },
    [loadQueuedWords, queuedWords, selectedWord],
  );

  const openCachedEntry = useCallback(
    (entry: GlossaryEntryDto) => {
      if (!reading) return;
      setIsDrawerOpen(true);
      setDrawerTab("explanation");
      setSelectedWord(entry.word);
      setSelectedContext(entry.context);
      setDeepExplanation(null);
      setExplainError(null);
      setIsSelectedWordQueued(false);
      setIsExplaining(false);
      setActiveExplanation(toExplanationResult(entry, reading));
    },
    [reading],
  );

  const refreshSelection = useCallback(() => {
    if (!selectedWord) return;
    void selectWord(selectedWord, selectedContext ?? undefined, true);
  }, [selectWord, selectedContext, selectedWord]);

  const requestDetailedExplanation = useCallback(async () => {
    if (!selectedWord || !reading) return;
    setIsDeepExplaining(true);
    setExplainError(null);

    try {
      const res = await readingsService.deepExplain(reading.id, {
        word: selectedWord,
        context: selectedContext ?? undefined,
      });
      setDeepExplanation(res.data.text);
    } catch (err: unknown) {
      setExplainError(
        err instanceof ApiClientError
          ? err.getUserMessage(readingLanguage)
          : flowT.readings.errors.deepExplainFailed,
      );
    } finally {
      setIsDeepExplaining(false);
    }
  }, [
    flowT.readings.errors.deepExplainFailed,
    reading,
    readingLanguage,
    selectedContext,
    selectedWord,
  ]);

  const clearSelection = useCallback(() => {
    setSelectedWord(null);
    setSelectedContext(null);
    setActiveExplanation(null);
    setDeepExplanation(null);
    setExplainError(null);
    setIsSelectedWordQueued(false);
  }, []);

  const openGlossaryDrawer = useCallback(
    (preferredTab?: ReadingDrawerTab) => {
      setIsDrawerOpen(true);
      setDrawerTab(preferredTab ?? (selectedWord ? "explanation" : "glossary"));
    },
    [selectedWord],
  );

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
    clearSelection();
  }, [clearSelection]);

  const toggleGlossaryEntrySave = useCallback(
    async (entryId: number, targetState: boolean) => {
      if (isSavingGlossary) return;

      setIsSavingGlossary(true);
      setExplainError(null);

      const applyOptimistic = async (): Promise<void> => {
        const existing = consultedEntries.find((item) => item.id === entryId);
        const now = new Date().toISOString();
        setActiveExplanation((prev) =>
          prev && prev.id === entryId ? { ...prev, isSaved: targetState } : prev,
        );
        if (existing) {
          const updated: GlossaryEntryDto = {
            ...existing,
            isSaved: targetState,
            savedAt: targetState ? now : null,
            updatedAt: now,
          };
          setConsultedEntries((prev) =>
            prev.map((item) => (item.id === entryId ? updated : item)),
          );
          await upsertOfflineReadingExplanation({
            readingId,
            userId,
            entry: updated,
          });
        }
        await enqueueOperation({
          type: "glossary",
          readingId,
          userId,
          payload: { explanationId: entryId, isSaved: targetState },
        });
        toast.info(flowT.readings.glossaryToggleQueuedNotice);
      };

      try {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          await applyOptimistic();
          return;
        }
        const res = await readingsService.toggleGlossarySave(entryId, {
          isSaved: targetState,
        });
        const updated = res.data;
        setActiveExplanation((prev) =>
          prev && prev.id === updated.id
            ? {
                ...prev,
                isSaved: updated.isSaved,
              }
            : prev,
        );
        setConsultedEntries((prev) => {
          const exists = prev.some((item) => item.id === updated.id);
          if (!exists) return [updated, ...prev];
          return prev.map((item) => (item.id === updated.id ? updated : item));
        });
        void upsertOfflineReadingExplanation({
          readingId,
          userId,
          entry: updated,
        });
      } catch (err: unknown) {
        if (isOfflineConnectivityFailure(err)) {
          await applyOptimistic();
        } else {
          setExplainError(
            err instanceof ApiClientError
              ? err.getUserMessage(readingLanguage)
              : flowT.readings.errors.glossaryUpdateFailed,
          );
        }
      } finally {
        setIsSavingGlossary(false);
      }
    },
    [
      consultedEntries,
      flowT.readings.errors.glossaryUpdateFailed,
      flowT.readings.glossaryToggleQueuedNotice,
      isSavingGlossary,
      readingId,
      readingLanguage,
      toast,
      userId,
    ],
  );

  const toggleSaveCurrent = useCallback(async () => {
    const explanationId = activeExplanation?.id;
    if (!explanationId) return;
    await toggleGlossaryEntrySave(explanationId, !activeExplanation.isSaved);
  }, [activeExplanation, toggleGlossaryEntrySave]);

  const toggleSaveEntry = useCallback(
    async (entry: GlossaryEntryDto) => {
      await toggleGlossaryEntrySave(entry.id, !entry.isSaved);
    },
    [toggleGlossaryEntrySave],
  );

  /**
   * Guarda explícitamente la lectura en IndexedDB y pide al Service Worker
   * cachear lectura, evaluación y resultado para uso completo sin red.
   */
  const saveForOffline = useCallback(async (): Promise<boolean> => {
    if (!reading) return false;
    const saved = await saveOfflineReading({
      reading,
      explanations: consultedEntries,
      userId,
    });
    if (!saved) {
      return false;
    }

    void warmOfflineWorkerPages(["/", "/readings", "/offline"], false);
    await warmOfflineWorkerPages(
      [
        `/readings/${reading.id}`,
        `/readings/${reading.id}/evaluate`,
        `/readings/${reading.id}/result`,
      ],
      true,
    );

    setIsSavedOffline(true);
    return true;
  }, [consultedEntries, reading, userId]);

  /** Quita la copia local de esta lectura del almacenamiento del dispositivo. */
  const removeOfflineCopy = useCallback(async (): Promise<void> => {
    if (!reading) return;
    await removeOfflineReading(reading.id, userId);
    setIsSavedOffline(false);
  }, [reading, userId]);

  const pronounceText = useCallback(
    (textToSpeak: string) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !reading ||
        !textToSpeak.trim()
      ) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = getSpeechLocale(reading.language);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    },
    [reading],
  );

  const decreaseFontScale = () =>
    setFontScale((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev));
  const increaseFontScale = () =>
    setFontScale((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));

  return {
    readingId,
    isValidId,
    isLoading,
    reading,
    readingLanguage,
    isOffline,
    isSavedOffline,
    saveForOffline,
    removeOfflineCopy,
    flowT,
    paragraphs,
    consultedEntries,
    queuedWords,
    isSelectedWordQueued,
    cancelQueuedWord,
    errorMessage,
    fontScale,
    decreaseFontScale,
    increaseFontScale,
    isDrawerOpen,
    drawerTab,
    setDrawerTab,
    openGlossaryDrawer,
    closeDrawer,
    selectedWord,
    selectedContext,
    activeExplanation,
    deepExplanation,
    isExplaining,
    isSavingGlossary,
    isDeepExplaining,
    explainError,
    savedTerms,
    selectWord,
    openCachedEntry,
    refreshSelection,
    requestDetailedExplanation,
    clearSelection,
    toggleSaveCurrent,
    toggleSaveEntry,
    pronounceText,
  };
}

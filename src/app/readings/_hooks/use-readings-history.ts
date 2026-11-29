"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/context";
import { useLocale } from "@/i18n";
import {
  ApiClientError,
  type ReadingDifficulty,
  type ReadingDto,
  readingsService,
  type TargetLanguageCode,
} from "@/lib";
import {
  isOfflineConnectivityFailure,
  listOfflineReadings,
  listPendingOperations,
  OFFLINE_CHANGED_EVENT,
  OFFLINE_SYNCED_EVENT,
  removeOfflineReading,
} from "@/lib/offline";

export type ReadingStatusFilter = "all" | "pending" | "completed";
export type ReadingLanguageFilter = "all" | TargetLanguageCode;
export type ReadingDifficultyFilter = "all" | ReadingDifficulty;

const PAGE_SIZE = 5;

/**
 * Hook de estado, filtrado y paginación para el historial de lecturas (`/readings`).
 */
export function useReadingsHistory() {
  const { locale, t } = useLocale();
  const { user, isAuthenticated } = useAuth();

  const [allReadings, setAllReadings] = useState<ReadingDto[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);
  const [offlineReadingIds, setOfflineReadingIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [pendingEvalReadingIds, setPendingEvalReadingIds] = useState<
    Set<number>
  >(() => new Set());
  const [isOffline, setIsOffline] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [statusFilter, setStatusFilterState] =
    useState<ReadingStatusFilter>("all");
  const [languageFilter, setLanguageFilterState] =
    useState<ReadingLanguageFilter>("all");
  const [difficultyFilter, setDifficultyFilterState] =
    useState<ReadingDifficultyFilter>("all");
  const [searchQuery, setSearchQueryState] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const userId = user?.id ?? "me";

  const refreshLocalState = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    const [localReadings, pendingOps] = await Promise.all([
      listOfflineReadings(userId),
      listPendingOperations(userId),
    ]);
    setOfflineReadingIds(new Set(localReadings.map((item) => item.id)));
    setPendingEvalReadingIds(
      new Set(
        pendingOps
          .filter((item) => item.type === "evaluate")
          .map((item) => item.readingId),
      ),
    );
  }, [isAuthenticated, userId]);

  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") {
      return;
    }
    let active = true;
    const syncLocalState = () => {
      void refreshLocalState().then(() => {
        if (!active) return;
      });
    };
    const handleSynced = () => {
      syncLocalState();
      setRefreshNonce((prev) => prev + 1);
    };

    void Promise.all([
      listOfflineReadings(userId),
      listPendingOperations(userId),
    ]).then(([localReadings, pendingOps]) => {
      if (!active) return;
      setOfflineReadingIds(new Set(localReadings.map((item) => item.id)));
      setPendingEvalReadingIds(
        new Set(
          pendingOps
            .filter((item) => item.type === "evaluate")
            .map((item) => item.readingId),
        ),
      );
    });
    window.addEventListener(OFFLINE_CHANGED_EVENT, syncLocalState);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_CHANGED_EVENT, syncLocalState);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    };
  }, [isAuthenticated, refreshLocalState, userId]);

  const fetchKey = isAuthenticated
    ? `${userId}-${locale}-${refreshNonce}`
    : null;
  const isLoading = Boolean(fetchKey && loadedKey !== fetchKey);

  useEffect(() => {
    if (!fetchKey) return;

    let cancelled = false;

    Promise.allSettled([
      readingsService.listCompleted(),
      readingsService.listPending(),
    ])
      .then(async ([completedRes, pendingRes]) => {
        if (cancelled) return;

        const completedList =
          completedRes.status === "fulfilled"
            ? (completedRes.value.data ?? [])
            : [];
        const pendingList =
          pendingRes.status === "fulfilled"
            ? (pendingRes.value.data ?? [])
            : [];

        const deduped = new Map<number, ReadingDto>();
        for (const item of [...pendingList, ...completedList]) {
          deduped.set(item.id, item);
        }

        const merged = Array.from(deduped.values()).sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setAllReadings(merged);

        if (
          completedRes.status === "rejected" &&
          pendingRes.status === "rejected"
        ) {
          const reason = completedRes.reason;

          if (
            isOfflineConnectivityFailure(completedRes.reason) &&
            isOfflineConnectivityFailure(pendingRes.reason)
          ) {
            const local = await listOfflineReadings(userId);
            if (!cancelled) {
              const offlineReadings = local
                .map((item) => item.reading)
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
                );
              setAllReadings(offlineReadings);
              setIsOffline(true);
              setErrorMessage(null);
              return;
            }
          }

          setIsOffline(false);
          setErrorMessage(
            reason instanceof ApiClientError
              ? reason.getUserMessage(locale)
              : t.readings.fetchErrorFallback,
          );
        } else {
          setIsOffline(false);
          setErrorMessage(null);
        }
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

  const counts = useMemo(() => {
    let pending = 0;
    let completed = 0;
    for (const item of allReadings) {
      if (item.status === "completed") completed += 1;
      else pending += 1;
    }
    return {
      all: allReadings.length,
      pending,
      completed,
    };
  }, [allReadings]);

  const filteredReadings = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return allReadings.filter((reading) => {
      if (statusFilter !== "all" && reading.status !== statusFilter) {
        return false;
      }
      if (languageFilter !== "all" && reading.language !== languageFilter) {
        return false;
      }
      if (
        difficultyFilter !== "all" &&
        (reading.difficulty ?? "medium") !== difficultyFilter
      ) {
        return false;
      }
      if (normalizedSearch) {
        const haystack = [
          reading.title,
          reading.description,
          reading.category ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    });
  }, [
    allReadings,
    difficultyFilter,
    languageFilter,
    searchQuery,
    statusFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredReadings.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedReadings = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredReadings.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredReadings, safeCurrentPage]);

  const setStatusFilter = (value: ReadingStatusFilter) => {
    setStatusFilterState(value);
    setCurrentPage(1);
  };

  const setLanguageFilter = (value: ReadingLanguageFilter) => {
    setLanguageFilterState(value);
    setCurrentPage(1);
  };

  const setDifficultyFilter = (value: ReadingDifficultyFilter) => {
    setDifficultyFilterState(value);
    setCurrentPage(1);
  };

  const setSearchQuery = (value: string) => {
    setSearchQueryState(value);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setStatusFilterState("all");
    setLanguageFilterState("all");
    setDifficultyFilterState("all");
    setSearchQueryState("");
    setCurrentPage(1);
  };

  const handleDeleteReading = async (readingId: number): Promise<boolean> => {
    if (deletingId !== null) return false;

    setDeletingId(readingId);
    setDeleteError(null);
    setDeleteNotice(null);
    try {
      await readingsService.remove(readingId);
      await removeOfflineReading(readingId, userId);
      setAllReadings((prev) => prev.filter((item) => item.id !== readingId));
      setDeleteNotice(t.readings.deleteSuccessNotice);
      return true;
    } catch (error) {
      setDeleteError(
        error instanceof ApiClientError
          ? error.getUserMessage(locale)
          : t.readings.deleteFailedFallback,
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  };

  const handleRemoveOfflineCopy = useCallback(
    async (readingId: number): Promise<void> => {
      await removeOfflineReading(readingId, userId);
      await refreshLocalState();
    },
    [refreshLocalState, userId],
  );

  const hasActiveFilters =
    statusFilter !== "all" ||
    languageFilter !== "all" ||
    difficultyFilter !== "all" ||
    searchQuery.trim().length > 0;

  return {
    isLoading,
    isOffline,
    offlineReadingIds,
    pendingEvalReadingIds,
    errorMessage,
    deletingId,
    deleteError,
    setDeleteError,
    deleteNotice,
    setDeleteNotice,
    counts,
    filteredCount: filteredReadings.length,
    paginatedReadings,
    statusFilter,
    languageFilter,
    difficultyFilter,
    searchQuery,
    currentPage: safeCurrentPage,
    totalPages,
    hasActiveFilters,
    setStatusFilter,
    setLanguageFilter,
    setDifficultyFilter,
    setSearchQuery,
    setCurrentPage,
    resetFilters,
    handleDeleteReading,
    handleRemoveOfflineCopy,
  };
}

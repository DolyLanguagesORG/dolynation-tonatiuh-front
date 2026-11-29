"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "@/components/ui";
import { useAuth } from "@/context";
import { formatMessage, useLocale } from "@/i18n";
import {
  listPendingOperations,
  OFFLINE_CHANGED_EVENT,
  OFFLINE_SYNCED_EVENT,
  useOnlineStatus,
} from "@/lib/offline";

/**
 * Barra discreta que informa al usuario autenticado cuando navega sin red
 * o cuando existen operaciones pendientes esperando sincronización.
 */
export function OfflineStatusBanner() {
  const isOnline = useOnlineStatus();
  const { user, isAuthenticated } = useAuth();
  const { t } = useLocale();
  const [pendingCount, setPendingCount] = useState(0);

  const userId = user?.id ?? "me";

  const refreshQueueCount = useCallback(async () => {
    if (!isAuthenticated) {
      setPendingCount((prev) => (prev === 0 ? prev : 0));
      return;
    }
    try {
      const items = await listPendingOperations(userId);
      setPendingCount((prev) => (prev === items.length ? prev : items.length));
    } catch {
      setPendingCount((prev) => (prev === 0 ? prev : 0));
    }
  }, [isAuthenticated, userId]);

  useEffect(() => {
    let active = true;
    const syncCount = () => {
      if (!active) return;
      void refreshQueueCount();
    };

    syncCount();
    window.addEventListener(OFFLINE_CHANGED_EVENT, syncCount);
    window.addEventListener(OFFLINE_SYNCED_EVENT, syncCount);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_CHANGED_EVENT, syncCount);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, syncCount);
    };
  }, [refreshQueueCount]);

  if (!isAuthenticated || (isOnline && pendingCount === 0)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-status-banner"
      className="border-b border-default bg-neutral-primary-soft px-4 py-2 text-xs text-heading"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            name={isOnline ? "refresh" : "clock"}
            size="xs"
            className="shrink-0 text-brand"
          />
          <span className="font-medium">
            {isOnline
              ? formatMessage(t.offline.bannerSyncing, { count: pendingCount })
              : pendingCount > 0
                ? formatMessage(t.offline.bannerOfflineWithQueue, {
                    count: pendingCount,
                  })
                : t.offline.bannerOffline}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] font-semibold uppercase">
          <Link
            href="/readings"
            className="underline underline-offset-4 hover:opacity-75"
          >
            {t.offline.openReadingsLink}
          </Link>
          <Link
            href="/glossary"
            className="underline underline-offset-4 hover:opacity-75"
          >
            {t.offline.openGlossaryLink}
          </Link>
        </div>
      </div>
    </div>
  );
}

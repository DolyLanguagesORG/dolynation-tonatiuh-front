"use client";

import { useEffect, useState } from "react";

import {
  ActionLink,
  Alert,
  Badge,
  Card,
  Container,
  Heading,
  Text,
} from "@/components/ui";
import { useAuth } from "@/context";
import { formatMessage, useLocale } from "@/i18n";
import {
  isOfflineGlossaryEnabled,
  listOfflineGlossary,
  listOfflineReadings,
  listPendingOperations,
  OFFLINE_CHANGED_EVENT,
  type OfflineReading,
  useOnlineStatus,
} from "@/lib/offline";

/**
 * Página mínima de respaldo sin conexión (`/offline`).
 *
 * El service worker la precachea para responder cuando no hay red ni una
 * copia previa en caché HTTP. Si el usuario tiene sesión hidratada, enlaza
 * las lecturas y el glosario guardados en IndexedDB y resume su cola pendiente.
 */
export default function OfflinePage() {
  const { t } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const online = useOnlineStatus();
  const [savedReadings, setSavedReadings] = useState<OfflineReading[]>([]);
  const [hasGlossaryCopy, setHasGlossaryCopy] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || user?.id == null) {
      return;
    }

    let cancelled = false;
    const loadSummary = () => {
      void Promise.all([
        listOfflineReadings(user.id),
        listOfflineGlossary(user.id),
        listPendingOperations(user.id),
      ])
        .then(([items, glossaryItems, pendingOps]) => {
          if (cancelled) return;
          setSavedReadings(items);
          setHasGlossaryCopy(
            glossaryItems.length > 0 || isOfflineGlossaryEnabled(user.id),
          );
          setPendingCount(pendingOps.length);
        })
        .catch(() => {
          if (cancelled) return;
          setSavedReadings([]);
          setHasGlossaryCopy(false);
          setPendingCount(0);
        });
    };

    loadSummary();
    window.addEventListener(OFFLINE_CHANGED_EVENT, loadSummary);
    return () => {
      cancelled = true;
      window.removeEventListener(OFFLINE_CHANGED_EVENT, loadSummary);
    };
  }, [isAuthenticated, user?.id]);

  return (
    <Container size="md" className="py-12">
      <Card padding="lg" className="flex flex-col items-start gap-5">
        <Badge variant="primary">{t.offline.eyebrow}</Badge>

        <div className="flex flex-col gap-2">
          <Heading as="h1" variant="display" mainHeading>
            {t.offline.title}
          </Heading>
          <Text variant="editorial" tone="muted" className="italic">
            {t.offline.description}
          </Text>
        </div>

        <Text variant="body" tone="subtle">
          {t.offline.pending}
        </Text>

        {isAuthenticated && pendingCount > 0 ? (
          <Alert variant="info" className="w-full">
            {formatMessage(t.offline.pendingQueueSummary, {
              count: pendingCount,
            })}
          </Alert>
        ) : null}

        {isAuthenticated && (savedReadings.length > 0 || hasGlossaryCopy) ? (
          <div className="flex w-full flex-col gap-2 border-t border-border pt-4">
            <Text variant="meta" tone="muted">
              {t.offline.savedReadingsTitle}
            </Text>
            <div className="flex flex-wrap gap-2">
              {savedReadings.map((item) => (
                <ActionLink
                  key={item.id}
                  href={`/readings/${item.id}`}
                  variant="secondary"
                  size="sm"
                >
                  {item.reading.title}
                </ActionLink>
              ))}
              {hasGlossaryCopy && (
                <ActionLink href="/glossary" variant="secondary" size="sm">
                  {t.offline.savedGlossaryLink}
                </ActionLink>
              )}
            </div>
          </div>
        ) : null}

        {online ? (
          <ActionLink href="/">{t.offline.retry}</ActionLink>
        ) : null}
      </Card>
    </Container>
  );
}

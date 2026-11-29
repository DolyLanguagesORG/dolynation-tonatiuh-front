"use client";

import { useEffect, useState } from "react";

import {
  ActionLink,
  Badge,
  Card,
  Container,
  Heading,
  Text,
} from "@/components/ui";
import { useAuth } from "@/context";
import { useLocale } from "@/i18n";
import { listOfflineReadings, type OfflineReading } from "@/lib/offline";

/**
 * Página mínima de respaldo sin conexión (`/offline`).
 *
 * El service worker la precachea para responder cuando no hay red ni una
 * copia previa en caché HTTP. Si el usuario tiene sesión hidratada y lecturas
 * guardadas en IndexedDB, las enlaza para abrirlas sin conexión.
 */
export default function OfflinePage() {
  const { t } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const [online, setOnline] = useState(true);
  const [savedReadings, setSavedReadings] = useState<OfflineReading[]>([]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || user?.id == null) {
      return;
    }

    let cancelled = false;
    void listOfflineReadings(user.id)
      .then((items) => {
        if (!cancelled) {
          setSavedReadings(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSavedReadings([]);
        }
      });

    return () => {
      cancelled = true;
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

        {isAuthenticated && savedReadings.length > 0 ? (
          <div className="flex w-full flex-col gap-2 border-t border-border pt-4">
            <Text variant="meta" tone="muted">
              {t.offline.savedReadingsTitle}
            </Text>
            <div className="flex flex-col gap-2">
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

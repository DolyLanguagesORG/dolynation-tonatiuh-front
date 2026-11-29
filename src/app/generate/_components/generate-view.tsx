"use client";

import { StudyParametersForm } from "@/components/study";
import {
  ActionLink,
  Alert,
  Badge,
  Container,
  PageHeader,
} from "@/components/ui";
import { useLocale } from "@/i18n";
import { useOnlineStatus } from "@/lib/offline";

/**
 * Vista interactiva de configuración y generación de lecturas (`/generate`).
 */
export function GenerateView() {
  const { t } = useLocale();
  const isOnline = useOnlineStatus();

  return (
    <Container size="lg" className="flex max-w-5xl flex-col gap-6">
      <PageHeader
        badges={<Badge variant="outline">{t.study.pageBadge}</Badge>}
        title={t.study.pageTitle}
        subtitle={t.study.pageSubtitle}
        titleVariant="title"
      />

      {!isOnline && (
        <Alert variant="info" title={t.offline.onlineOnlyTitle}>
          <div className="flex flex-col items-start gap-3">
            <span>{t.offline.generateOnlineOnlyDescription}</span>
            <div className="flex flex-wrap items-center gap-2">
              <ActionLink href="/readings" variant="primary" size="sm">
                {t.offline.openReadingsLink}
              </ActionLink>
              <ActionLink href="/glossary" variant="secondary" size="sm">
                {t.offline.openGlossaryLink}
              </ActionLink>
            </div>
          </div>
        </Alert>
      )}

      <StudyParametersForm variant="standalone" />
    </Container>
  );
}

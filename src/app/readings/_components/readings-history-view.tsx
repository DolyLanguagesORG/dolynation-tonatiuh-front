"use client";

import { ReadingsFiltersBar } from "@/app/readings/_components/readings-filters-bar";
import { ReadingsHistoryTable } from "@/app/readings/_components/readings-history-table";
import { useReadingsHistory } from "@/app/readings/_hooks/use-readings-history";
import { RequireAuth } from "@/components/auth";
import {
  ActionLink,
  Alert,
  Container,
  Icon,
  PageHeader,
  SkeletonCard,
} from "@/components/ui";
import { useTourHost, useTourRunContext } from "@/components/tour/tour-engine";
import { useLocale } from "@/i18n";

/**
 * Vista principal modular del Historial de Lecturas (`/readings` - Figma #09).
 */
export function ReadingsHistoryView() {
  const { locale, t } = useLocale();
  const history = useReadingsHistory();

  // El recorrido de "Mis lecturas" explica la lista: si no hay ninguna, el
  // texto cambia (no tiene sentido explicar una tabla vacia).
  useTourRunContext({ readingsCount: history.counts.all });
  useTourHost("readings", !history.isLoading);

  return (
    <RequireAuth>
      <Container size="xl" className="flex flex-col gap-8">
        <PageHeader
          eyebrow={t.readings.historyEyebrow}
          title={t.readings.historyTitle}
          subtitle={t.readings.historySubtitle}
          actions={
            <ActionLink
              href="/generate"
              variant="primary"
              size="md"
              leftIcon={<Icon name="sparkles" size="sm" />}
              data-tour="readings-new"
            >
              {t.nav.newReadingCta}
            </ActionLink>
          }
        />

        {history.errorMessage && (
          <Alert variant="error" title={t.readings.loadHistoryErrorTitle}>
            {history.errorMessage}
          </Alert>
        )}

        {history.deleteError && (
          <Alert
            variant="error"
            title={t.readings.deleteErrorTitle}
            onDismiss={() => history.setDeleteError(null)}
          >
            {history.deleteError}
          </Alert>
        )}

        {history.deleteNotice && (
          <Alert
            variant="success"
            title={t.readings.syncCompletedTitle}
            onDismiss={() => history.setDeleteNotice(null)}
          >
            {history.deleteNotice}
          </Alert>
        )}

        <ReadingsFiltersBar
          data-tour="readings-filters"
          t={t}
          locale={locale}
          counts={history.counts}
          statusFilter={history.statusFilter}
          languageFilter={history.languageFilter}
          difficultyFilter={history.difficultyFilter}
          searchQuery={history.searchQuery}
          onStatusChange={history.setStatusFilter}
          onLanguageChange={history.setLanguageFilter}
          onDifficultyChange={history.setDifficultyFilter}
          onSearchChange={history.setSearchQuery}
        />

        {history.isLoading ? (
          <SkeletonCard lines={5} label={t.readings.loadingHistory} />
        ) : (
          <ReadingsHistoryTable
            t={t}
            locale={locale}
            readings={history.paginatedReadings}
            totalFilteredCount={history.filteredCount}
            currentPage={history.currentPage}
            totalPages={history.totalPages}
            hasActiveFilters={history.hasActiveFilters}
            deletingId={history.deletingId}
            offlineReadingIds={history.offlineReadingIds}
            pendingEvalReadingIds={history.pendingEvalReadingIds}
            isOffline={history.isOffline}
            onPageChange={history.setCurrentPage}
            onResetFilters={history.resetFilters}
            onDeleteReading={history.handleDeleteReading}
            onRemoveOfflineCopy={history.handleRemoveOfflineCopy}
          />
        )}
      </Container>
    </RequireAuth>
  );
}

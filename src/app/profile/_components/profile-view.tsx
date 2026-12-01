"use client";

import { ActiveSessionsCard } from "@/app/profile/_components/active-sessions-card";
import { LearningPreferencesCard } from "@/app/profile/_components/learning-preferences-card";
import { ProfileOverviewCard } from "@/app/profile/_components/profile-overview-card";
import { SecurityMfaCard } from "@/app/profile/_components/security-mfa-card";
import { SecurityRecoveryCard } from "@/app/profile/_components/security-recovery-card";
import { StreakCalendarCard } from "@/app/profile/_components/streak-calendar-card";
import { SubscriptionPlanCard } from "@/app/profile/_components/subscription-plan-card";
import { TourHelpCard } from "@/components/tour/tour-help-card";
import { useTourHost } from "@/components/tour/tour-engine";
import { useProfileData } from "@/app/profile/_hooks/use-profile-data";
import { RequireAuth } from "@/components/auth";
import {
  StripeCheckoutModal,
  StripeSetupMethodModal,
} from "@/components/billing";
import { Alert, Container, Eyebrow, SkeletonCard } from "@/components/ui";
import { formatMessage } from "@/i18n";
import { useOnlineStatus } from "@/lib/offline";
import { formatPlanPriceFromBillingConfig } from "@/lib/plan-presentation";

function ProfileContent() {
  const isOnline = useOnlineStatus();
  const data = useProfileData();
  const { t, locale } = data;

  const activeTier =
    data.currentSubscription?.tier ??
    data.billingStatus?.tier ??
    data.resolvedUser?.subscriptionTier ??
    null;

  const checkoutTier = data.checkoutSession?.tier ?? "dolly_plus";

  // El recorrido del perfil espera a que los datos esten cargados: hasta
  // entonces las tarjetas (y sus anclas) no existen.
  useTourHost("profile", !data.isLoading);
  const isUnlockCheckout = data.checkoutKind === "language_unlock";

  return (
    <Container size="lg" className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 id="main-heading" tabIndex={-1} className="sr-only">
          {t.nav.profileAndProgress}
        </h1>
        <Eyebrow tone="heading">{t.profile.eyebrow}</Eyebrow>
      </div>

      {!isOnline && (
        <Alert variant="info" title={t.offline.onlineOnlyTitle}>
          {t.offline.profileOnlineOnlyDescription}
        </Alert>
      )}

      {data.isLoading ? (
        <SkeletonCard lines={5} label={t.profile.loadingProfile} />
      ) : (
        <>
          <ProfileOverviewCard
            t={t}
            locale={locale}
            user={data.resolvedUser}
            historySummary={data.historySummary}
            isSavingProfile={data.isSavingProfile}
            onSaveName={data.handleUpdateFullName}
          />

          <StreakCalendarCard
            t={t}
            locale={locale}
            currentStreak={data.resolvedStreakCount}
            streakDays={data.streakDays}
          />

          <LearningPreferencesCard
            t={t}
            locale={locale}
            activeTier={activeTier}
            languageUnlockPriceLabel={data.languageUnlockPriceLabel}
            activeLanguages={data.activeLanguageItems}
            languagesSettings={data.languagesSettings}
            categories={data.resolvedCategories}
            selectedCategoryIds={data.selectedCategoryIds}
            isSaving={data.isSavingPreferences}
            isUnlockingLanguage={data.isUnlockingLanguage}
            accessRequestsEnabled={data.accessRequestsEnabled}
            pendingLanguageUnlockRequest={data.pendingLanguageUnlockRequest}
            latestRejectedLanguageUnlockRequest={
              data.latestRejectedLanguageUnlockRequest
            }
            isCancellingRequest={data.isCancellingRequest}
            onPromoteLanguage={data.handlePromoteLanguage}
            onUpdateLanguages={data.handleUpdateLanguages}
            onUnlockLanguageChange={data.handleUnlockLanguageChange}
            onCancelAccessRequest={data.handleCancelAccessRequest}
            onRefreshAccessRequests={data.handleRefreshAccessRequests}
            onToggleCategory={data.handleToggleCategory}
            onAddCustomCategory={data.handleAddCustomCategory}
            onDeleteCategory={data.handleDeleteCategory}
            customCategoryError={data.customCategoryError}
            onClearCustomCategoryError={data.clearCustomCategoryError}
          />

          <TourHelpCard />

          <SubscriptionPlanCard
            t={t}
            locale={locale}
            currentSubscription={data.currentSubscription}
            billingConfig={data.billingConfig}
            billingStatus={data.billingStatus}
            invoices={data.invoices}
            plans={data.plans}
            isLoadingPlans={data.isLoadingPlans}
            plansError={data.plansError}
            isSavingPlan={data.isSavingPlan}
            isManagingBilling={data.isManagingBilling}
            isLoggingOutAll={data.isLoggingOutAll}
            accessRequestsEnabled={data.accessRequestsEnabled}
            pendingSubscriptionRequest={data.pendingSubscriptionRequest}
            latestRejectedSubscriptionRequest={
              data.latestRejectedSubscriptionRequest
            }
            isCancellingRequest={data.isCancellingRequest}
            onSelectPlan={data.handleSelectPlan}
            onChangePaidPlan={data.handleChangePaidPlan}
            onCancelSubscription={data.handleCancelSubscription}
            onResumeSubscription={data.handleResumeSubscription}
            onOpenUpdateCard={data.handleOpenUpdateCard}
            onOpenBillingPortal={data.handleOpenBillingPortal}
            onCancelAccessRequest={data.handleCancelAccessRequest}
            onLogoutAll={data.handleLogoutAll}
            captchaContainerRef={data.captchaContainerRef}
          />

          <SecurityMfaCard
            t={t}
            locale={locale}
            hasLocalPassword={data.recoveryStatus?.hasLocalPassword ?? true}
            mfaStatus={data.mfaStatus}
            mfaSetup={data.mfaSetup}
            revealedBackupCodes={data.revealedBackupCodes}
            isManagingMfa={data.isManagingMfa}
            onStartSetup={data.handleStartMfaSetup}
            onCancelSetup={data.handleCancelMfaSetup}
            onConfirmSetup={data.handleConfirmMfaSetup}
            onRegenerateBackupCodes={data.handleRegenerateBackupCodes}
            onDisableMfa={data.handleDisableMfa}
            onDismissBackupCodes={data.handleDismissBackupCodes}
            onNotifyCopied={data.notifySecurityInfo}
          />

          {data.recoveryStatus?.hasLocalPassword === true && (
            <SecurityRecoveryCard
              t={t}
              locale={locale}
              recoveryStatus={data.recoveryStatus}
              pendingPhoneVerification={data.pendingPhoneVerification}
              isManagingRecovery={data.isManagingRecovery}
              onSaveSecurityQuestion={data.handleSaveSecurityQuestion}
              onRemoveSecurityQuestion={data.handleRemoveSecurityQuestion}
              onStartPhoneVerification={data.handleStartPhoneVerification}
              onConfirmPhoneVerification={data.handleConfirmPhoneVerification}
              onCancelPhoneVerification={data.handleCancelPhoneVerification}
              onRemoveRecoveryPhone={data.handleRemoveRecoveryPhone}
            />
          )}

          <ActiveSessionsCard
            t={t}
            locale={locale}
            sessions={data.activeSessions}
            isRefreshing={data.isRefreshingSessions}
            revokingSessionId={data.revokingSessionId}
            isLoggingOutAll={data.isLoggingOutAll}
            onRefresh={data.handleRefreshSessions}
            onRevokeSession={data.handleRevokeSession}
            onLogoutAll={data.handleLogoutAll}
          />

          <StripeCheckoutModal
            session={data.checkoutSession}
            productTitle={
              isUnlockCheckout
                ? t.billing.checkout.languageUnlockTitle
                : formatMessage(t.billing.checkout.subscriptionTitle, {
                    plan: t.plans.tiers[checkoutTier]?.name ?? checkoutTier,
                  })
            }
            productDescription={
              isUnlockCheckout
                ? t.billing.checkout.languageUnlockDescription
                : t.plans.tiers[checkoutTier]?.description
            }
            amountLabel={
              isUnlockCheckout
                ? data.languageUnlockPriceLabel
                : formatPlanPriceFromBillingConfig(
                    checkoutTier,
                    data.billingConfig,
                    locale,
                  )
            }
            isRecurring={!isUnlockCheckout}
            t={t}
            onClose={() => data.setCheckoutSession(null)}
            onSuccess={(sessionId) => {
              void data.handleCheckoutCompleted(sessionId);
            }}
          />

          <StripeSetupMethodModal
            setupSession={data.setupIntentSession}
            t={t}
            locale={locale}
            onClose={() => data.setSetupIntentSession(null)}
            onSuccess={(summary) => {
              void data.handlePaymentMethodSaved(summary);
            }}
          />
        </>
      )}
    </Container>
  );
}

/**
 * Vista protegida de Perfil y Progreso (`/profile`).
 */
export function ProfileView() {
  return (
    <RequireAuth>
      <ProfileContent />
    </RequireAuth>
  );
}

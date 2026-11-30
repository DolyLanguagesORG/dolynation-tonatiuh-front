"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useTurnstile } from "@/components/security";
import { useAuth } from "@/context";
import { useToast } from "@/context/toast-context";
import { useNavigationGuard } from "@/hooks";
import { formatMessage, useLocale } from "@/i18n";
import {
  ApiClientError,
  type AuthSessionItem,
  authService,
  type BillingInvoice,
  type BillingPaymentMethodSummary,
  type BillingStatusResponse,
  billingService,
  canonicalCategoryKey,
  type CategoriesSettings,
  type CheckoutSessionResponse,
  createBillingIdempotencyKey,
  formatBillingAmount,
  historyService,
  type HistorySummary,
  type LanguagesSettings,
  MAX_CATEGORY_LENGTH,
  type MfaDisableInput,
  type MfaSetupResponse,
  type MfaStatusResponse,
  MIN_CATEGORY_LENGTH,
  MIN_USER_CATEGORIES,
  type PaidSubscriptionTier,
  type PhoneRecoveryChannel,
  type RecoveryStatusResponse,
  type RemoveRecoveryMethodInput,
  type SetSecurityQuestionInput,
  settingsService,
  type SetupIntentResponse,
  type StartRecoveryPhoneInput,
  subscriptionsService,
  type SubscriptionTier,
  type TargetLanguageCode,
  type UserProfile,
  type UserSubscriptionResponse,
  usersService,
  validateCategoryInput,
} from "@/lib";
import { useBillingConfig } from "@/lib/hooks/use-billing-config";
import { useSubscriptionPlans } from "@/lib/hooks/use-subscription-plans";

/**
 * Hook de datos y mutaciones para la vista de Perfil y Progreso (`/profile`).
 */
export function useProfileData() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const toast = useToast();
  const {
    user,
    subscription: authSubscription,
    languagesSettings: authLanguagesSettings,
    categoriesSettings: authCategoriesSettings,
    isAuthenticated,
    accessRequests,
    accessRequestsEnabled = false,
    reloadAccountState,
    refreshPreferences,
    refreshAccessRequests,
    submitAccessRequest,
    cancelAccessRequest,
    selectPlan,
    selectLanguages,
    logout,
    logoutAll,
    syncUserProfile,
  } = useAuth();
  const {
    plans,
    isLoading: isLoadingPlans,
    error: plansError,
  } = useSubscriptionPlans(locale);
  const {
    config: billingConfig,
    isStripeActive,
    ensureConfig: ensureBillingConfig,
  } = useBillingConfig();
  const effectiveAccessRequestsEnabled =
    accessRequestsEnabled && !isStripeActive;
  const captcha = useTurnstile(
    effectiveAccessRequestsEnabled ? "access_request" : "subscription_select",
  );

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [historySummary, setHistorySummary] = useState<HistorySummary | null>(
    null,
  );
  const [streakDays, setStreakDays] = useState<readonly boolean[]>([]);
  const [streakCount, setStreakCount] = useState<number | null>(null);
  const [currentSubscription, setCurrentSubscription] =
    useState<UserSubscriptionResponse | null>(null);
  const [languagesSettings, setLanguagesSettings] =
    useState<LanguagesSettings | null>(null);
  const [categoriesSettings, setCategoriesSettings] =
    useState<CategoriesSettings | null>(null);
  const [draftCategoryIds, setDraftCategoryIds] = useState<string[] | null>(
    null,
  );
  const [customCategoryItems, setCustomCategoryItems] = useState<
    { id: string; name: string }[]
  >([]);
  const [customCategoryError, setCustomCategoryError] = useState<string | null>(
    null,
  );

  const [billingStatus, setBillingStatus] =
    useState<BillingStatusResponse | null>(null);
  const [invoices, setInvoices] = useState<readonly BillingInvoice[]>([]);
  const [checkoutSession, setCheckoutSession] =
    useState<CheckoutSessionResponse | null>(null);
  const [checkoutKind, setCheckoutKind] = useState<
    "subscription" | "language_unlock" | null
  >(null);
  const [setupIntentSession, setSetupIntentSession] =
    useState<SetupIntentResponse | null>(null);

  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);
  const [isUnlockingLanguage, setIsUnlockingLanguage] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [isManagingBilling, setIsManagingBilling] = useState(false);
  const [isCancellingRequest, setIsCancellingRequest] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  const [mfaStatus, setMfaStatus] = useState<MfaStatusResponse | null>(null);
  const [mfaSetup, setMfaSetup] = useState<MfaSetupResponse | null>(null);
  const [revealedBackupCodes, setRevealedBackupCodes] = useState<
    string[] | null
  >(null);
  const [activeSessions, setActiveSessions] = useState<AuthSessionItem[]>([]);
  const [isManagingMfa, setIsManagingMfa] = useState(false);
  const [recoveryStatus, setRecoveryStatus] =
    useState<RecoveryStatusResponse | null>(null);
  const [pendingPhoneVerification, setPendingPhoneVerification] = useState<{
    channel: PhoneRecoveryChannel;
    phoneE164: string;
    maskedPhone: string | null;
    expiresInMinutes: number;
    devCode?: string;
  } | null>(null);
  const [isManagingRecovery, setIsManagingRecovery] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<number | null>(
    null,
  );
  const [isRefreshingSessions, setIsRefreshingSessions] = useState(false);

  const fetchKey = isAuthenticated ? `${user?.id ?? "me"}-${locale}` : null;
  const isLoading = Boolean(fetchKey && loadedKey !== fetchKey);
  const refreshAccessRequestsRef = useRef(refreshAccessRequests);
  const syncUserProfileRef = useRef(syncUserProfile);

  useEffect(() => {
    refreshAccessRequestsRef.current = refreshAccessRequests;
  }, [refreshAccessRequests]);

  useEffect(() => {
    syncUserProfileRef.current = syncUserProfile;
  }, [syncUserProfile]);

  /**
   * El candado de navegacion bloquea la salida mientras una operacion esta
   * en curso (guardar el perfil, cambiar el plan, pagar...).
   *
   * Cuando la operacion termina hay que llamar a `allowNextNavigation()` en
   * su `finally`: si no, el candado sigue activo hasta que el efecto que lo
   * registra se limpia, y ese limpiado llega tarde (despues del pintado).
   * Con el candado puesto, el `beforeunload` impide salir de la pantalla.
   */
  const { allowNextNavigation } = useNavigationGuard({
    active:
      isSavingProfile ||
      isSavingPreferences ||
      isUnlockingLanguage ||
      isSavingPlan ||
      isManagingBilling ||
      isManagingMfa ||
      isManagingRecovery,
    message:
      isSavingPlan || isManagingBilling || isUnlockingLanguage
        ? t.navigationGuard.paymentInProgressMessage
        : t.navigationGuard.unsavedChangesMessage,
  });

  // Limpia flags de carga si el navegador restaura desde bfcache tras volver de Stripe.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePageShow = (event: PageTransitionEvent): void => {
      if (event.persisted) {
        setIsSavingPlan(false);
        setIsUnlockingLanguage(false);
        setIsManagingBilling(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const reportSuccess = (message: string, title?: string): void => {
    toast.success(message, title ? { title } : undefined);
  };

  const reportError = (err: unknown, fallbackMessage: string): void => {
    const message =
      err instanceof ApiClientError
        ? err.getUserMessage(locale)
        : fallbackMessage;
    toast.error(message, {
      title: t.profile.hooks.saveErrorTitle,
    });
  };

  useEffect(() => {
    if (!fetchKey) return;

    let cancelled = false;

    Promise.allSettled([
      usersService.getProfile(),
      usersService.getStreak({ days: 365 }),
      historyService.getSummary(),
      settingsService.getLanguages(),
      settingsService.getCategories(),
      subscriptionsService.getCurrentSubscription(),
      refreshAccessRequestsRef.current
        ? refreshAccessRequestsRef.current()
        : Promise.resolve(),
      typeof authService.getMfaStatus === "function"
        ? authService.getMfaStatus()
        : Promise.resolve(null),
      typeof authService.listSessions === "function"
        ? authService.listSessions()
        : Promise.resolve(null),
      typeof authService.getRecoveryStatus === "function"
        ? authService.getRecoveryStatus()
        : Promise.resolve(null),
    ])
      .then(
        ([
          profileRes,
          streakRes,
          historyRes,
          langsRes,
          catsRes,
          subscriptionRes,
          ,
          mfaStatusRes,
          sessionsRes,
          recoveryStatusRes,
        ]) => {
          if (cancelled) return;

          if (profileRes.status === "fulfilled" && profileRes.value.data) {
            setProfile(profileRes.value.data);
            if (typeof profileRes.value.data.currentStreak === "number") {
              setStreakCount(profileRes.value.data.currentStreak);
            }
            syncUserProfileRef.current?.({
              currentStreak: profileRes.value.data.currentStreak,
              lastStreakDate: profileRes.value.data.lastStreakDate,
              fullName: profileRes.value.data.fullName,
            });
          }
          if (streakRes.status === "fulfilled" && streakRes.value.data) {
            if (Array.isArray(streakRes.value.data.days)) {
              setStreakDays(streakRes.value.data.days.map(Boolean));
            }
          }
          if (historyRes.status === "fulfilled" && historyRes.value.data) {
            setHistorySummary(historyRes.value.data);
          }
          if (langsRes.status === "fulfilled" && langsRes.value.data) {
            setLanguagesSettings(langsRes.value.data);
          }
          if (catsRes.status === "fulfilled" && catsRes.value.data) {
            setCategoriesSettings(catsRes.value.data);
          }
          if (
            subscriptionRes.status === "fulfilled" &&
            subscriptionRes.value.data
          ) {
            setCurrentSubscription(subscriptionRes.value.data);
          }
          if (
            mfaStatusRes.status === "fulfilled" &&
            mfaStatusRes.value?.data
          ) {
            setMfaStatus(mfaStatusRes.value.data);
          }
          if (
            sessionsRes.status === "fulfilled" &&
            Array.isArray(sessionsRes.value?.data?.sessions)
          ) {
            setActiveSessions(sessionsRes.value.data.sessions);
          }
          if (
            recoveryStatusRes.status === "fulfilled" &&
            recoveryStatusRes.value?.data
          ) {
            setRecoveryStatus(recoveryStatusRes.value.data);
          }
        },
      )
      .finally(() => {
        if (!cancelled) {
          setLoadedKey(fetchKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey]);

  useEffect(() => {
    if (!fetchKey || !isStripeActive) {
      return;
    }

    let cancelled = false;

    Promise.allSettled([
      billingService.getStatus(),
      billingService.listInvoices(),
    ]).then(([statusRes, invoicesRes]) => {
      if (cancelled) return;

      if (statusRes.status === "fulfilled" && statusRes.value.data) {
        setBillingStatus(statusRes.value.data);
      }
      if (
        invoicesRes.status === "fulfilled" &&
        Array.isArray(invoicesRes.value.data)
      ) {
        setInvoices(invoicesRes.value.data);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, isStripeActive]);

  const effectiveSubscription = currentSubscription ?? authSubscription;
  const effectiveLanguagesSettings = languagesSettings ?? authLanguagesSettings;
  const effectiveCategoriesSettings =
    categoriesSettings ?? authCategoriesSettings;

  const refreshBillingSnapshot = async (): Promise<void> => {
    if (!isStripeActive) return;
    const [statusRes, invoicesRes] = await Promise.allSettled([
      billingService.getStatus(),
      billingService.listInvoices(),
    ]);
    if (statusRes.status === "fulfilled" && statusRes.value.data) {
      setBillingStatus(statusRes.value.data);
    }
    if (
      invoicesRes.status === "fulfilled" &&
      Array.isArray(invoicesRes.value.data)
    ) {
      setInvoices(invoicesRes.value.data);
    }
  };

  const handleUpdateFullName = async (nextName: string): Promise<boolean> => {
    const clean = nextName.trim();
    if (!clean) return false;

    setIsSavingProfile(true);
    try {
      const updated = await usersService.updateProfile({ fullName: clean });
      setProfile(updated.data);
      syncUserProfile?.({
        currentStreak: updated.data.currentStreak,
        lastStreakDate: updated.data.lastStreakDate,
        fullName: updated.data.fullName,
      });
      await reloadAccountState();
      reportSuccess(
        t.profile.savedProfileNotice,
        t.profile.hooks.changesSavedTitle,
      );
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.updateProfileError);
      return false;
    } finally {
      setIsSavingProfile(false);
      allowNextNavigation();
    }
  };

  const commitCategories = async (
    nextCategories: string[],
    onErrorMessage?: (msg: string) => void,
  ): Promise<boolean> => {
    setIsSavingPreferences(true);
    try {
      const res = await settingsService.updateCategories({
        categories: nextCategories,
      });
      setCategoriesSettings(res.data);
      setDraftCategoryIds(null);
      await refreshPreferences();
      reportSuccess(
        t.profile.savedPreferencesNotice,
        t.profile.hooks.prefsSavedTitle,
      );
      return true;
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.getUserMessage(locale)
          : t.profile.hooks.updateCategoriesError;
      onErrorMessage?.(message);
      reportError(err, t.profile.hooks.updateCategoriesError);
      return false;
    } finally {
      setIsSavingPreferences(false);
      allowNextNavigation();
    }
  };

  const handleToggleCategory = async (categoryId: string): Promise<void> => {
    if (isSavingPreferences) return;

    const savedCategories = effectiveCategoriesSettings?.selected ?? [];
    const currentSelected = draftCategoryIds ?? savedCategories;
    const exists = currentSelected.some(
      (id) => id.toLowerCase() === categoryId.toLowerCase(),
    );
    const nextCategories = exists
      ? currentSelected.filter(
          (id) => id.toLowerCase() !== categoryId.toLowerCase(),
        )
      : [...currentSelected, categoryId];

    // Si ya tenía 3+ guardadas, no permitimos bajar de 3.
    if (
      exists &&
      savedCategories.length >= MIN_USER_CATEGORIES &&
      nextCategories.length < MIN_USER_CATEGORIES
    ) {
      toast.warning(t.profile.minCategoriesNotice);
      return;
    }

    // Si aún no alcanza el mínimo de 3 categorías, acumulamos en borrador local
    // hasta llegar a 3 antes de sincronizar con el backend.
    if (nextCategories.length < MIN_USER_CATEGORIES) {
      setDraftCategoryIds(nextCategories);
      toast.info(
        formatMessage(t.profile.hooks.selectMinCategoriesInfo, {
          min: MIN_USER_CATEGORIES,
          count: nextCategories.length,
        }),
      );
      return;
    }

    await commitCategories(nextCategories);
  };

  const handleAddCustomCategory = async (name: string): Promise<boolean> => {
    const validation = validateCategoryInput(name);
    if (!validation.ok) {
      const errorMsg =
        validation.reason === "required"
          ? t.categoryValidation.requiredError
          : validation.reason === "length"
            ? formatMessage(t.categoryValidation.lengthError, {
                min: MIN_CATEGORY_LENGTH,
                max: MAX_CATEGORY_LENGTH,
              })
            : t.categoryValidation.formatError;
      setCustomCategoryError(errorMsg);
      toast.warning(errorMsg);
      return false;
    }

    const clean = validation.cleaned;
    const currentSelected =
      draftCategoryIds ?? effectiveCategoriesSettings?.selected ?? [];
    const alreadyExists = currentSelected.some(
      (id) => canonicalCategoryKey(id) === validation.canonicalKey,
    );
    if (alreadyExists) {
      setCustomCategoryError(null);
      toast.info(
        formatMessage(t.profile.hooks.categoryAlreadySelectedInfo, {
          name: clean,
        }),
      );
      return true;
    }

    const maxCategories =
      effectiveSubscription?.plan?.maxCategories ??
      effectiveSubscription?.usage?.categoriesLimit ??
      null;
    if (maxCategories !== null && currentSelected.length >= maxCategories) {
      const limitMsg = formatMessage(t.categoryValidation.maxLimitError, {
        max: maxCategories,
      });
      setCustomCategoryError(limitMsg);
      toast.warning(limitMsg);
      return false;
    }

    setCustomCategoryError(null);
    const nextCategories = [...currentSelected, clean];
    if (nextCategories.length < MIN_USER_CATEGORIES) {
      let approvedName = clean;
      try {
        const validated = await settingsService.validateCategory({
          category: clean,
        });
        approvedName = validated.data?.category ?? clean;
      } catch (err) {
        if (!(err instanceof ApiClientError && err.status === 404)) {
          const message =
            err instanceof ApiClientError
              ? err.getUserMessage(locale)
              : t.profile.hooks.updateCategoriesError;
          setCustomCategoryError(message);
          reportError(err, t.profile.hooks.updateCategoriesError);
          return false;
        }
      }

      const canonicalApproved = canonicalCategoryKey(approvedName);
      setCustomCategoryItems((prev) =>
        prev.some((item) => canonicalCategoryKey(item.id) === canonicalApproved)
          ? prev
          : [...prev, { id: approvedName, name: approvedName }],
      );
      setDraftCategoryIds([...currentSelected, approvedName]);
      toast.info(
        formatMessage(t.profile.hooks.categoryAddedDraftInfo, {
          name: approvedName,
          count: currentSelected.length + 1,
          min: MIN_USER_CATEGORIES,
        }),
      );
      return true;
    }

    let failureMsg: string | null = null;
    const ok = await commitCategories(nextCategories, (msg) => {
      failureMsg = msg;
    });
    if (!ok) {
      if (failureMsg) {
        setCustomCategoryError(failureMsg);
      }
      return false;
    }
    setCustomCategoryItems((prev) =>
      prev.some((item) => canonicalCategoryKey(item.id) === validation.canonicalKey)
        ? prev
        : [...prev, { id: clean, name: clean }],
    );
    return true;
  };

  const handleDeleteCategory = async (categoryId: string): Promise<boolean> => {
    if (isSavingPreferences) return false;

    const normalizedTarget = categoryId.trim().toLowerCase();
    if (!normalizedTarget) return false;

    const savedCategories = effectiveCategoriesSettings?.selected ?? [];
    const currentSelected = draftCategoryIds ?? savedCategories;
    const isCurrentlySelected = currentSelected.some(
      (id) => id.toLowerCase() === normalizedTarget,
    );
    const inServerCatalog = (effectiveCategoriesSettings?.catalog ?? []).some(
      (item) => item.id.toLowerCase() === normalizedTarget,
    );
    const inServerSelected = savedCategories.some(
      (id) => id.toLowerCase() === normalizedTarget,
    );

    if (
      (isCurrentlySelected &&
        currentSelected.length <= MIN_USER_CATEGORIES &&
        inServerSelected) ||
      (inServerSelected && savedCategories.length <= MIN_USER_CATEGORIES)
    ) {
      toast.warning(t.profile.hooks.deleteMinCategoriesNotice);
      return false;
    }

    if (!inServerCatalog && !inServerSelected) {
      setCustomCategoryItems((prev) =>
        prev.filter((item) => item.id.toLowerCase() !== normalizedTarget),
      );
      if (draftCategoryIds !== null) {
        setDraftCategoryIds((prev) =>
          prev
            ? prev.filter((id) => id.toLowerCase() !== normalizedTarget)
            : null,
        );
      }
      reportSuccess(
        t.profile.hooks.deletedCategoryNotice,
        t.profile.hooks.prefsSavedTitle,
      );
      return true;
    }

    setIsSavingPreferences(true);
    try {
      const res = await settingsService.deleteCategory(categoryId);
      setCategoriesSettings(res.data);
      setCustomCategoryItems((prev) =>
        prev.filter((item) => item.id.toLowerCase() !== normalizedTarget),
      );
      setDraftCategoryIds(null);
      await refreshPreferences();
      reportSuccess(
        t.profile.hooks.deletedCategoryNotice,
        t.profile.hooks.prefsSavedTitle,
      );
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.deleteCategoryError);
      return false;
    } finally {
      setIsSavingPreferences(false);
      allowNextNavigation();
    }
  };

  const handlePromoteLanguage = async (
    code: TargetLanguageCode,
  ): Promise<void> => {
    if (isSavingPreferences) return;
    const saved =
      effectiveLanguagesSettings?.selected &&
      effectiveLanguagesSettings.selected.length > 0
        ? effectiveLanguagesSettings.selected
        : (profile?.selectedLanguages ?? []);
    const active =
      effectiveLanguagesSettings?.active &&
      effectiveLanguagesSettings.active.length > 0
        ? effectiveLanguagesSettings.active
        : saved;

    if (!active.includes(code) || active[0] === code) {
      return;
    }

    setIsSavingPreferences(true);
    try {
      if (saved.includes(code)) {
        const reordered: TargetLanguageCode[] = [
          code,
          ...saved.filter((item) => item !== code),
        ];
        const res = await settingsService.reorderLanguages({
          languages: reordered,
        });
        setLanguagesSettings(res.data);
        await refreshPreferences();
      } else {
        const maxSlots =
          effectiveLanguagesSettings?.maxLanguages ?? active.length;
        const nextSelection: TargetLanguageCode[] = [
          code,
          ...active.filter((item) => item !== code),
        ].slice(0, maxSlots);
        const updated = await selectLanguages(nextSelection);
        setLanguagesSettings(updated);
      }
      reportSuccess(
        t.profile.savedPreferencesNotice,
        t.profile.hooks.prefsSavedTitle,
      );
    } catch (err) {
      reportError(err, t.profile.hooks.reorderLanguagesError);
    } finally {
      setIsSavingPreferences(false);
      allowNextNavigation();
    }
  };

  const handleUpdateLanguages = async (
    nextLanguages: TargetLanguageCode[],
  ): Promise<boolean> => {
    if (isSavingPreferences || nextLanguages.length === 0) return false;

    setIsSavingPreferences(true);
    try {
      const updated = await selectLanguages(nextLanguages);
      setLanguagesSettings(updated);
      const subRes = await subscriptionsService.getCurrentSubscription();
      setCurrentSubscription(subRes.data);
      reportSuccess(
        t.profile.savedPreferencesNotice,
        t.profile.hooks.prefsSavedTitle,
      );
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.updateLanguagesError);
      return false;
    } finally {
      setIsSavingPreferences(false);
      allowNextNavigation();
    }
  };

  const handleUnlockLanguageChange = async (
    message?: string,
  ): Promise<boolean> => {
    if (isUnlockingLanguage) return false;

    setIsUnlockingLanguage(true);
    try {
      // Se decide con la configuración real: si no carga, no se cae al desbloqueo manual.
      const activeBilling = await ensureBillingConfig();
      const stripeActive = activeBilling.provider === "stripe";
      if (stripeActive) {
        const captchaToken = await captcha.execute("billing_checkout");
        const idemKey = createBillingIdempotencyKey("lang_unlock");
        const sessionRes = await billingService.createLanguageUnlockCheckout(
          { uiMode: activeBilling.uiMode },
          idemKey,
          captchaToken ? { captchaToken } : undefined,
        );
        if (sessionRes.data.uiMode === "hosted" && sessionRes.data.url) {
          allowNextNavigation();
          if (typeof window !== "undefined") {
            window.location.assign(sessionRes.data.url);
          }
          return true;
        }
        setCheckoutKind("language_unlock");
        setCheckoutSession(sessionRes.data);
        return true;
      }

      if (accessRequestsEnabled) {
        const captchaToken = await captcha.execute("access_request");
        const trimmed = message?.trim();
        const requestPayload = {
          type: "language_unlock" as const,
          ...(trimmed ? { message: trimmed } : {}),
        };
        if (captchaToken) {
          await submitAccessRequest(requestPayload, { captchaToken });
        } else {
          await submitAccessRequest(requestPayload);
        }
        reportSuccess(t.profile.hooks.unlockRequestSuccess);
        return true;
      }

      const res = await settingsService.unlockLanguageChange();
      setLanguagesSettings(res.data);
      await refreshPreferences();
      reportSuccess(t.profile.hooks.unlockSuccess);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.unlockError);
      return false;
    } finally {
      captcha.reset();
      setIsUnlockingLanguage(false);
      allowNextNavigation();
    }
  };

  const handleSelectPlan = async (
    tier: SubscriptionTier,
    message?: string,
  ): Promise<boolean> => {
    if (isSavingPlan) return false;

    setIsSavingPlan(true);
    try {
      const activeBilling = await ensureBillingConfig();
      const stripeActive = activeBilling.provider === "stripe";
      if (stripeActive && (tier === "dolly_plus" || tier === "dolly_pro")) {
        const hasActiveStripe = Boolean(
          billingStatus?.subscription &&
            billingStatus.subscription.status !== "canceled",
        );
        if (hasActiveStripe) {
          return await handleChangePaidPlan(tier);
        }

        const captchaToken = await captcha.execute("billing_checkout");
        const idemKey = createBillingIdempotencyKey(`sub_${tier}`);
        const sessionRes = await billingService.createSubscriptionCheckout(
          { tier, uiMode: activeBilling.uiMode },
          idemKey,
          captchaToken ? { captchaToken } : undefined,
        );
        if (sessionRes.data.uiMode === "hosted" && sessionRes.data.url) {
          allowNextNavigation();
          if (typeof window !== "undefined") {
            window.location.assign(sessionRes.data.url);
          }
          return true;
        }
        setCheckoutKind("subscription");
        setCheckoutSession(sessionRes.data);
        return true;
      }

      if (accessRequestsEnabled && !stripeActive) {
        const captchaToken = await captcha.execute("access_request");
        const trimmed = message?.trim();
        const requestPayload = {
          type: "subscription" as const,
          tier,
          ...(trimmed ? { message: trimmed } : {}),
        };
        if (captchaToken) {
          await submitAccessRequest(requestPayload, { captchaToken });
        } else {
          await submitAccessRequest(requestPayload);
        }
        const planDisplayName =
          t.plans.tiers[tier]?.name ??
          plans.find((item) => item.id === tier)?.name ??
          tier;
        reportSuccess(
          formatMessage(t.profile.hooks.planRequestSuccess, {
            name: planDisplayName,
          }),
        );
        return true;
      }

      const captchaToken = await captcha.execute("subscription_select");
      const updatedSub = captchaToken
        ? await selectPlan(tier, { captchaToken })
        : await selectPlan(tier);
      setCurrentSubscription(updatedSub);

      const [profileRes, langsRes, catsRes, freshSubRes] =
        await Promise.allSettled([
          usersService.getProfile(),
          settingsService.getLanguages(),
          settingsService.getCategories(),
          subscriptionsService.getCurrentSubscription(),
        ]);

      if (profileRes.status === "fulfilled" && profileRes.value.data) {
        setProfile(profileRes.value.data);
        if (typeof profileRes.value.data.currentStreak === "number") {
          setStreakCount(profileRes.value.data.currentStreak);
        }
        syncUserProfile?.({
          currentStreak: profileRes.value.data.currentStreak,
          lastStreakDate: profileRes.value.data.lastStreakDate,
          fullName: profileRes.value.data.fullName,
        });
      }
      if (langsRes.status === "fulfilled" && langsRes.value.data) {
        setLanguagesSettings(langsRes.value.data);
      }
      if (catsRes.status === "fulfilled" && catsRes.value.data) {
        setCategoriesSettings(catsRes.value.data);
      }
      if (freshSubRes.status === "fulfilled" && freshSubRes.value.data) {
        setCurrentSubscription(freshSubRes.value.data);
      }

      const planDisplayName = updatedSub.plan?.name ?? tier;
      reportSuccess(
        formatMessage(t.profile.hooks.planUpdatedNotice, {
          name: planDisplayName,
        }),
      );
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.switchPlanError);
      return false;
    } finally {
      captcha.reset();
      setIsSavingPlan(false);
      allowNextNavigation();
    }
  };

  const handleChangePaidPlan = async (
    tier: PaidSubscriptionTier,
  ): Promise<boolean> => {
    if (isManagingBilling) return false;
    setIsManagingBilling(true);
    try {
      const idemKey = createBillingIdempotencyKey(`change_${tier}`);
      const res = await billingService.changePlan({ tier }, idemKey);
      setBillingStatus(res.data);
      await handleRefreshAccessRequests();
      await refreshBillingSnapshot();
      const planDisplayName = t.plans.tiers[tier]?.name ?? tier;
      reportSuccess(
        formatMessage(t.profile.hooks.planUpdatedNotice, {
          name: planDisplayName,
        }),
      );
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.switchPlanError);
      return false;
    } finally {
      setIsManagingBilling(false);
      allowNextNavigation();
    }
  };

  const handleCancelSubscription = async (): Promise<boolean> => {
    if (isManagingBilling) return false;
    setIsManagingBilling(true);
    try {
      const res = await billingService.cancelSubscription();
      setBillingStatus(res.data);
      await handleRefreshAccessRequests();
      reportSuccess(t.billing.subscriptionManage.cancelSuccessToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.switchPlanError);
      return false;
    } finally {
      setIsManagingBilling(false);
      allowNextNavigation();
    }
  };

  const handleResumeSubscription = async (): Promise<boolean> => {
    if (isManagingBilling) return false;
    setIsManagingBilling(true);
    try {
      const res = await billingService.resumeSubscription();
      setBillingStatus(res.data);
      await handleRefreshAccessRequests();
      reportSuccess(t.billing.subscriptionManage.resumeSuccessToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.switchPlanError);
      return false;
    } finally {
      setIsManagingBilling(false);
      allowNextNavigation();
    }
  };

  const handleOpenUpdateCard = async (): Promise<void> => {
    if (isManagingBilling) return;
    setIsManagingBilling(true);
    try {
      const captchaToken = await captcha.execute("billing_setup_intent");
      const idemKey = createBillingIdempotencyKey("setup_intent");
      const res = await billingService.createSetupIntent(
        idemKey,
        captchaToken ? { captchaToken } : undefined,
      );
      setSetupIntentSession(res.data);
    } catch (err) {
      reportError(err, t.billing.checkout.errorTitle);
    } finally {
      captcha.reset();
      setIsManagingBilling(false);
      allowNextNavigation();
    }
  };

  const handlePaymentMethodSaved = async (
    summary: BillingPaymentMethodSummary,
  ): Promise<void> => {
    setSetupIntentSession(null);
    setBillingStatus((prev) =>
      prev && prev.subscription
        ? {
            ...prev,
            subscription: {
              ...prev.subscription,
              paymentMethod: summary,
            },
          }
        : prev,
    );
    await refreshBillingSnapshot();
    reportSuccess(t.billing.subscriptionManage.cardUpdatedToast);
  };

  const handleOpenBillingPortal = async (): Promise<void> => {
    if (isManagingBilling) return;
    setIsManagingBilling(true);
    try {
      const res = await billingService.createPortal();
      if (res.data.url && typeof window !== "undefined") {
        allowNextNavigation();
        window.location.assign(res.data.url);
      }
    } catch (err) {
      reportError(err, t.billing.checkout.errorTitle);
    } finally {
      setIsManagingBilling(false);
      allowNextNavigation();
    }
  };

  const handleCheckoutCompleted = async (sessionId: string): Promise<void> => {
    setCheckoutSession(null);
    const completedKind = checkoutKind;
    setCheckoutKind(null);
    try {
      const syncRes = await billingService.syncCheckoutSession(sessionId);
      setBillingStatus(syncRes.data);
      await handleRefreshAccessRequests();
      await refreshBillingSnapshot();
      if (completedKind === "language_unlock") {
        reportSuccess(t.profile.hooks.unlockSuccess);
      } else {
        reportSuccess(t.billing.checkout.paymentSuccessToast);
      }
    } catch {
      allowNextNavigation();
      router.replace(
        `/billing/return?session_id=${encodeURIComponent(sessionId)}`,
      );
    }
  };

  const handleCancelAccessRequest = async (
    requestId: number,
  ): Promise<boolean> => {
    if (isCancellingRequest) return false;
    setIsCancellingRequest(true);
    try {
      await cancelAccessRequest(requestId);
      reportSuccess(t.profile.hooks.cancelRequestSuccess);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.cancelRequestError);
      return false;
    } finally {
      setIsCancellingRequest(false);
    }
  };

  const handleRefreshAccessRequests = async (): Promise<void> => {
    const [, profileRes, langsRes, catsRes, subscriptionRes] =
      await Promise.allSettled([
        reloadAccountState(),
        usersService.getProfile(),
        settingsService.getLanguages(),
        settingsService.getCategories(),
        subscriptionsService.getCurrentSubscription(),
      ]);

    if (profileRes.status === "fulfilled" && profileRes.value.data) {
      setProfile(profileRes.value.data);
      if (typeof profileRes.value.data.currentStreak === "number") {
        setStreakCount(profileRes.value.data.currentStreak);
      }
      syncUserProfile?.({
        currentStreak: profileRes.value.data.currentStreak,
        lastStreakDate: profileRes.value.data.lastStreakDate,
        fullName: profileRes.value.data.fullName,
      });
    }
    if (langsRes.status === "fulfilled" && langsRes.value.data) {
      setLanguagesSettings(langsRes.value.data);
    }
    if (catsRes.status === "fulfilled" && catsRes.value.data) {
      setCategoriesSettings(catsRes.value.data);
    }
    if (
      subscriptionRes.status === "fulfilled" &&
      subscriptionRes.value.data
    ) {
      setCurrentSubscription(subscriptionRes.value.data);
    }
  };

  const handleLogoutAll = async (): Promise<void> => {
    if (isLoggingOutAll) return;
    setIsLoggingOutAll(true);
    try {
      await logoutAll();
      allowNextNavigation();
      router.replace("/login");
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleStartMfaSetup = async (): Promise<boolean> => {
    if (isManagingMfa) return false;
    setIsManagingMfa(true);
    try {
      const res = await authService.setupMfa();
      setMfaSetup(res.data);
      setRevealedBackupCodes(null);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingMfa(false);
      allowNextNavigation();
    }
  };

  const handleCancelMfaSetup = (): void => {
    setMfaSetup(null);
  };

  const handleConfirmMfaSetup = async (code: string): Promise<boolean> => {
    if (isManagingMfa) return false;
    setIsManagingMfa(true);
    try {
      const res = await authService.confirmMfa({ code: code.trim() });
      const backupCodes = Array.isArray(res.data.backupCodes)
        ? res.data.backupCodes
        : [];
      setRevealedBackupCodes(backupCodes);
      setMfaStatus({
        enabled: true,
        enabledAt: new Date().toISOString(),
        backupCodesRemaining: backupCodes.length,
      });
      setMfaSetup(null);
      syncUserProfile?.({ mfaEnabled: true });
      reportSuccess(t.profile.security.mfa.enabledToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingMfa(false);
      allowNextNavigation();
    }
  };

  const handleRegenerateBackupCodes = async (code: string): Promise<boolean> => {
    if (isManagingMfa) return false;
    setIsManagingMfa(true);
    try {
      const res = await authService.regenerateMfaBackupCodes({
        code: code.trim(),
      });
      const backupCodes = Array.isArray(res.data.backupCodes)
        ? res.data.backupCodes
        : [];
      setRevealedBackupCodes(backupCodes);
      setMfaStatus((prev) => ({
        enabled: prev?.enabled ?? true,
        enabledAt: prev?.enabledAt ?? null,
        backupCodesRemaining: backupCodes.length,
      }));
      reportSuccess(t.profile.security.mfa.regeneratedToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingMfa(false);
      allowNextNavigation();
    }
  };

  const handleDisableMfa = async (
    input: MfaDisableInput,
  ): Promise<boolean> => {
    if (isManagingMfa) return false;
    setIsManagingMfa(true);
    try {
      await authService.disableMfa({
        code: input.code.trim(),
        ...(input.password?.trim() ? { password: input.password } : {}),
      });
      setMfaStatus({
        enabled: false,
        enabledAt: null,
        backupCodesRemaining: 0,
      });
      setMfaSetup(null);
      setRevealedBackupCodes(null);
      syncUserProfile?.({ mfaEnabled: false });
      reportSuccess(t.profile.security.mfa.disabledToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingMfa(false);
      allowNextNavigation();
    }
  };

  const handleDismissBackupCodes = (): void => {
    setRevealedBackupCodes(null);
  };

  const handleRefreshSessions = async (): Promise<void> => {
    if (isRefreshingSessions) return;
    setIsRefreshingSessions(true);
    try {
      const res = await authService.listSessions();
      if (Array.isArray(res.data?.sessions)) {
        setActiveSessions(res.data.sessions);
      }
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
    } finally {
      setIsRefreshingSessions(false);
    }
  };

  const handleRevokeSession = async (sessionId: number): Promise<boolean> => {
    if (revokingSessionId !== null) return false;
    setRevokingSessionId(sessionId);
    try {
      const res = await authService.revokeSession(sessionId);
      setActiveSessions((prev) =>
        prev.filter((session) => session.id !== sessionId),
      );
      if (res.data?.isCurrentSession) {
        if (typeof logout === "function") {
          await logout();
        }
        allowNextNavigation();
        router.replace("/login");
        return true;
      }
      reportSuccess(t.profile.security.sessions.revokeSuccessToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setRevokingSessionId(null);
      allowNextNavigation();
    }
  };

  const notifySecurityInfo = (message: string): void => {
    reportSuccess(message);
  };

  const handleSaveSecurityQuestion = async (
    input: SetSecurityQuestionInput,
  ): Promise<boolean> => {
    if (isManagingRecovery) return false;
    setIsManagingRecovery(true);
    try {
      const res = await authService.setSecurityQuestion(input);
      if (res.data) {
        setRecoveryStatus(res.data);
      }
      reportSuccess(t.profile.security.recovery.questionSavedToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingRecovery(false);
      allowNextNavigation();
    }
  };

  const handleRemoveSecurityQuestion = async (
    input: RemoveRecoveryMethodInput,
  ): Promise<boolean> => {
    if (isManagingRecovery) return false;
    setIsManagingRecovery(true);
    try {
      const res = await authService.removeSecurityQuestion(input);
      if (res.data) {
        setRecoveryStatus(res.data);
      }
      reportSuccess(t.profile.security.recovery.questionRemovedToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingRecovery(false);
      allowNextNavigation();
    }
  };

  const handleStartPhoneVerification = async (
    input: StartRecoveryPhoneInput,
  ): Promise<boolean> => {
    if (isManagingRecovery) return false;
    setIsManagingRecovery(true);
    try {
      const res = await authService.startRecoveryPhoneVerification(input);
      setPendingPhoneVerification({
        channel: res.data.channel,
        phoneE164: input.phoneE164.trim(),
        maskedPhone: res.data.maskedPhone,
        expiresInMinutes: res.data.expiresInMinutes,
        ...(res.data.devCode ? { devCode: res.data.devCode } : {}),
      });
      reportSuccess(t.profile.security.recovery.phoneCodeSentToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingRecovery(false);
      allowNextNavigation();
    }
  };

  const handleConfirmPhoneVerification = async (
    code: string,
  ): Promise<boolean> => {
    if (isManagingRecovery) return false;
    setIsManagingRecovery(true);
    try {
      const res = await authService.confirmRecoveryPhoneVerification({
        code: code.trim(),
      });
      if (res.data) {
        setRecoveryStatus(res.data);
      }
      setPendingPhoneVerification(null);
      reportSuccess(t.profile.security.recovery.phoneVerifiedToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingRecovery(false);
      allowNextNavigation();
    }
  };

  const handleCancelPhoneVerification = (): void => {
    setPendingPhoneVerification(null);
  };

  const handleRemoveRecoveryPhone = async (
    input: RemoveRecoveryMethodInput,
  ): Promise<boolean> => {
    if (isManagingRecovery) return false;
    setIsManagingRecovery(true);
    try {
      const res = await authService.removeRecoveryPhone(input);
      if (res.data) {
        setRecoveryStatus(res.data);
      }
      setPendingPhoneVerification(null);
      reportSuccess(t.profile.security.recovery.phoneRemovedToast);
      return true;
    } catch (err) {
      reportError(err, t.profile.hooks.saveErrorTitle);
      return false;
    } finally {
      setIsManagingRecovery(false);
      allowNextNavigation();
    }
  };

  const resolvedUser =
    profile && user ? { ...user, ...profile } : (profile ?? user);
  const resolvedStreakCount = streakCount ?? resolvedUser?.currentStreak ?? 0;
  const baseCatalog = effectiveCategoriesSettings?.catalog ?? [];

  const selectedCategoryIds =
    draftCategoryIds ?? (effectiveCategoriesSettings?.selected ?? []);
  const catalogMap = new Map<string, { id: string; name: string }>();
  for (const item of baseCatalog) {
    catalogMap.set(item.id.toLowerCase(), {
      id: item.id,
      name: item.name,
    });
  }
  for (const item of [
    ...customCategoryItems,
    ...selectedCategoryIds.map((id) => ({ id, name: id })),
  ]) {
    const key = item.id.toLowerCase();
    if (!catalogMap.has(key)) {
      catalogMap.set(key, item);
    }
  }
  const resolvedCategories = Array.from(catalogMap.values());

  const activeLanguageCodes: TargetLanguageCode[] =
    effectiveLanguagesSettings?.active &&
    effectiveLanguagesSettings.active.length > 0
      ? effectiveLanguagesSettings.active
      : effectiveLanguagesSettings?.selected &&
          effectiveLanguagesSettings.selected.length > 0
        ? effectiveLanguagesSettings.selected
        : (profile?.selectedLanguages ?? []);

  const activeLanguageItems = activeLanguageCodes.map((code, index) => ({
    code,
    name: t.languages[code] ?? code.toUpperCase(),
    isPrimary: index === 0,
  }));

  const pendingSubscriptionRequest =
    accessRequests?.pendingSubscriptionRequest ?? null;
  const pendingLanguageUnlockRequest =
    accessRequests?.pendingLanguageUnlockRequest ?? null;
  const latestRejectedSubscriptionRequest = !pendingSubscriptionRequest
    ? (accessRequests?.requests.find(
        (item) =>
          item.requestType === "subscription" && item.status === "rejected",
      ) ?? null)
    : null;
  const latestRejectedLanguageUnlockRequest = !pendingLanguageUnlockRequest
    ? (accessRequests?.requests.find(
        (item) =>
          item.requestType === "language_unlock" && item.status === "rejected",
      ) ?? null)
    : null;

  const languageUnlockPriceLabel = isStripeActive
    ? formatBillingAmount(
        billingConfig.languageUnlock.amountCents,
        billingConfig.languageUnlock.currency || billingConfig.currency,
      )
    : null;

  return {
    locale,
    t,
    captchaContainerRef: captcha.containerRef,
    resolvedUser,
    resolvedStreakCount,
    historySummary,
    streakDays,
    currentSubscription: effectiveSubscription,
    billingConfig,
    isStripeActive,
    billingStatus,
    invoices,
    checkoutSession,
    checkoutKind,
    setupIntentSession,
    languageUnlockPriceLabel,
    plans,
    isLoadingPlans,
    plansError,
    languagesSettings: effectiveLanguagesSettings,
    resolvedCategories,
    selectedCategoryIds,
    customCategoryError,
    clearCustomCategoryError: () => setCustomCategoryError(null),
    activeLanguageItems,
    accessRequestsEnabled: effectiveAccessRequestsEnabled,
    pendingSubscriptionRequest,
    pendingLanguageUnlockRequest,
    latestRejectedSubscriptionRequest,
    latestRejectedLanguageUnlockRequest,
    isLoading,
    isSavingProfile,
    isSavingPreferences,
    isUnlockingLanguage,
    isSavingPlan,
    isManagingBilling,
    isCancellingRequest,
    isLoggingOutAll,
    mfaStatus,
    mfaSetup,
    revealedBackupCodes,
    activeSessions,
    isManagingMfa,
    recoveryStatus,
    pendingPhoneVerification,
    isManagingRecovery,
    revokingSessionId,
    isRefreshingSessions,
    setCheckoutSession,
    setSetupIntentSession,
    handleUpdateFullName,
    handleToggleCategory,
    handleAddCustomCategory,
    handleDeleteCategory,
    handlePromoteLanguage,
    handleUpdateLanguages,
    handleUnlockLanguageChange,
    handleSelectPlan,
    handleChangePaidPlan,
    handleCancelSubscription,
    handleResumeSubscription,
    handleOpenUpdateCard,
    handlePaymentMethodSaved,
    handleOpenBillingPortal,
    handleCheckoutCompleted,
    handleCancelAccessRequest,
    handleRefreshAccessRequests,
    handleLogoutAll,
    handleStartMfaSetup,
    handleCancelMfaSetup,
    handleConfirmMfaSetup,
    handleRegenerateBackupCodes,
    handleDisableMfa,
    handleDismissBackupCodes,
    handleRefreshSessions,
    handleRevokeSession,
    notifySecurityInfo,
    handleSaveSecurityQuestion,
    handleRemoveSecurityQuestion,
    handleStartPhoneVerification,
    handleConfirmPhoneVerification,
    handleCancelPhoneVerification,
    handleRemoveRecoveryPhone,
  };
}

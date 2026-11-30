import type { BrowserContext, Page, Route } from "@playwright/test";

export type SubscriptionTier = "dolly" | "dolly_plus" | "dolly_pro";
export type TargetLanguageCode = "es" | "en" | "fr" | "it";
export type UserRole = "student" | "admin";
export type AccessRequestType = "subscription" | "language_unlock";
export type AccessRequestStatus =
  "pending" | "approved" | "rejected" | "cancelled";

export interface MockUserState {
  id: number;
  email: string;
  fullName: string | null;
  role?: UserRole;
  subscriptionTier: SubscriptionTier | null;
  currentStreak: number;
  lastStreakDate: string | null;
  emailVerifiedAt: string | null;
  mfaEnabled?: boolean;
  locale: TargetLanguageCode;
  createdAt: string;
}

export interface MockAuthSession {
  id: number;
  deviceLabel: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface MockAccessRequest {
  id: number;
  userId: number;
  userEmail: string;
  userFullName: string | null;
  userLocale: TargetLanguageCode;
  userEmailVerifiedAt: string | null;
  userCurrentTier: SubscriptionTier | null;
  requestType: AccessRequestType;
  requestedTier: SubscriptionTier | null;
  currentTier: SubscriptionTier | null;
  userMessage: string | null;
  status: AccessRequestStatus;
  rejectionReason: string | null;
  reviewedByUserId: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockAdminUser {
  id: number;
  email: string;
  fullName: string | null;
  role: UserRole;
  subscriptionTier: SubscriptionTier | null;
  emailVerifiedAt: string | null;
  locale: TargetLanguageCode;
  pendingRequestsCount: number;
  createdAt: string;
}

export interface MockReading {
  id: number;
  userId: number;
  title: string;
  description: string;
  content: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  language: TargetLanguageCode;
  wordCount: number;
  status: "pending" | "completed";
  originType?: "personal" | "friend_copy" | "friend_streak";
  sourceReadingId?: number | null;
  friendStreakDayId?: number | null;
  score: number | null;
  feedback: string | null;
  userResponse: string | null;
  passed: boolean | null;
  createdAt: string;
  updatedAt: string | null;
  deletedAt: string | null;
}

export interface MockFriend {
  id: number;
  friend: {
    id: number;
    fullName: string;
    since: string;
  };
  createdAt: string;
}

export interface MockFriendRequest {
  requestId: number;
  id: number;
  fullName: string;
  since: string;
  direction: "incoming" | "outgoing";
  origin: "email" | "invite_link";
  createdAt: string;
}

export interface MockFriendInviteLink {
  id: number;
  token: string;
  inviterUserId: number;
  inviterName: string;
  maxUses: number | null;
  usesCount: number;
  expiresAt: string;
  revokedAt: string | null;
}

export interface MockBlockedUser {
  id: number;
  fullName: string;
  createdAt: string;
}

export interface MockFriendReading {
  id: number;
  title: string;
  description: string;
  content: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  language: TargetLanguageCode;
  wordCount: number;
  createdAt: string;
}

export interface MockFriendStreak {
  id: number;
  status: "pending_partner" | "active" | "paused" | "ended";
  myCategories: string[];
  partnerCategories: string[];
  language: TargetLanguageCode;
  difficulty: "easy" | "medium" | "hard";
  size: "short" | "medium" | "long";
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  myCompletedToday: boolean;
  partnerCompletedToday: boolean;
  friendUserId: number;
  _todayReadingId?: number | null;
}

export interface MockGlossaryEntry {
  id: number;
  readingId: number;
  readingTitle: string;
  readingAvailable?: boolean;
  word: string;
  normalizedWord: string;
  entryType: "word" | "phrase";
  language: TargetLanguageCode;
  difficulty: "easy" | "medium" | "hard";
  context: string | null;
  literalMeaning: string | null;
  explanation: string;
  wordBreakdown: {
    token: string;
    lemma: string;
    partOfSpeech: string;
    literalDefinition: string;
  }[];
  otherWaysToSay: { expression: string; note: string }[];
  otherContexts: {
    contextLabel: string;
    explanation: string;
    example: string;
  }[];
  isSaved: boolean;
  savedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockBackendConfig {
  emailVerificationRequired?: boolean;
  accessRequestsEnabled?: boolean;
  billingProvider?: "manual" | "stripe";
  validVerificationToken?: string;
  validResetToken?: string;
  categoryDailyLimit?: number;
  initialAuthenticated?: boolean;
  initialUser?: Partial<MockUserState>;
  initialSelectedLanguages?: TargetLanguageCode[];
  initialSelectedCategories?: string[];
  initialLastLanguageChangeAt?: string | null;
  initialLanguageChangeCredits?: number;
  initialReadings?: MockReading[];
  /**
   * Si el navegador de la prueba se comporta como alguien que ya hizo el
   * recorrido de bienvenida. Por omision, si.
   */
  initialTourSeen?: boolean;
  initialExplanations?: MockGlossaryEntry[];
  initialAccessRequests?: MockAccessRequest[];
  initialAdminUsers?: MockAdminUser[];
  initialReadingsCreatedToday?: number;
  initialCategoriesEvaluatedToday?: string[];
  initialFriends?: MockFriend[];
  initialIncomingFriendRequests?: MockFriendRequest[];
  initialOutgoingFriendRequests?: MockFriendRequest[];
  initialFriendInviteLinks?: MockFriendInviteLink[];
  initialBlockedUsers?: MockBlockedUser[];
  initialFriendReadingsByUserId?: Record<number, MockFriendReading[]>;
  initialFriendCategoriesByUserId?: Record<number, string[]>;
  initialFriendStreaks?: MockFriendStreak[];
  initialMfaEnabled?: boolean;
  initialMfaValidCode?: string;
  initialMfaBackupCodes?: string[];
  initialSessions?: MockAuthSession[];
  initialRecoveryHasLocalPassword?: boolean;
  initialRecoveryQuestionKey?:
    | "first_pet"
    | "childhood_city"
    | "first_school"
    | "favorite_teacher"
    | "favorite_book"
    | "birth_hospital"
    | null;
  initialRecoveryAnswer?: string | null;
  initialRecoveryPhoneE164?: string | null;
  recoveryPhoneChannelsAvailable?: boolean;
  recoveryPhoneProviderMode?: "disabled" | "mock" | "twilio";
  recoveryValidOtp?: string;
  oauthProviders?: Array<{
    provider: "google" | "microsoft";
    enabled: boolean;
    authorizationEndpoint?: string;
    clientId?: string;
    redirectUri?: string;
    scopes?: string[];
  }>;
  captchaConfig?: {
    enabled: boolean;
    provider?: "disabled" | "turnstile";
    siteKey?: string | null;
    appearance?: "interaction-only" | "always" | "execute";
  };
}

export const PLAN_CATALOG = [
  {
    id: "dolly",
    name: "Dolly",
    description:
      "Plan inicial enfocado en un idioma con hasta 10 lecturas nuevas al día.",
    maxCategories: 10,
    maxLanguages: 1,
    allowedLanguages: ["es", "en", "fr", "it"] as TargetLanguageCode[],
    dailyReadingsLimit: 10,
    dailyQuestionsLimit: 30,
  },
  {
    id: "dolly_plus",
    name: "Dolly Plus",
    description:
      "Plan intermedio para practicar hasta 2 idiomas simultáneos y 20 lecturas al día.",
    maxCategories: 25,
    maxLanguages: 2,
    allowedLanguages: ["es", "en", "fr", "it"] as TargetLanguageCode[],
    dailyReadingsLimit: 20,
    dailyQuestionsLimit: 80,
  },
  {
    id: "dolly_pro",
    name: "Dolly Pro",
    description:
      "Acceso total sin límites diarios ni restricciones de idioma o categorías.",
    maxCategories: null,
    maxLanguages: 4,
    allowedLanguages: ["es", "en", "fr", "it"] as TargetLanguageCode[],
    dailyReadingsLimit: null,
    dailyQuestionsLimit: null,
  },
] as const;

const LANGUAGE_CATALOG: { id: TargetLanguageCode; name: string }[] = [
  { id: "es", name: "Español" },
  { id: "en", name: "Inglés" },
  { id: "fr", name: "Francés" },
  { id: "it", name: "Italiano" },
];

const BLOCKED_CATEGORY_PATTERNS = [
  /ignore\s+previous/i,
  /system\s+prompt/i,
  /porn/i,
  /nsfw/i,
  /fuck/i,
  /shit/i,
  /^(?:asdf|qwer|zxcv|([a-z])\1{4,}|[bcdfghjklmnpqrstvwxyz]{7,})$/i,
];

function jsonResponse(route: Route, status: number, body: unknown) {
  return route.fulfill({
    status,
    contentType: "application/json; charset=utf-8",
    body: JSON.stringify(body),
  });
}

function errorResponse(
  route: Route,
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
) {
  return jsonResponse(route, status, {
    message,
    data: null,
    error: { code, message, ...(details ? { details } : {}) },
  });
}

function okResponse(route: Route, data: unknown, status = 200) {
  return jsonResponse(route, status, {
    message: "OK",
    data,
    error: null,
  });
}

export interface MockBackendHandle {
  state: {
    offline: boolean;
    user: MockUserState | null;
    sessionActive: boolean;
    accessRequestsEnabled: boolean;
    selectedLanguages: TargetLanguageCode[];
    selectedCategories: string[];
    lastLanguageChangeAt: string | null;
    languageChangeCredits: number;
    readings: MockReading[];
    readingsCreatedToday: number;
    categoriesEvaluatedToday: string[];
    explanations: MockGlossaryEntry[];
    accessRequests: MockAccessRequest[];
    adminUsers: MockAdminUser[];
    friends: MockFriend[];
    incomingFriendRequests: MockFriendRequest[];
    outgoingFriendRequests: MockFriendRequest[];
    friendInviteLinks: MockFriendInviteLink[];
    blockedUsers: MockBlockedUser[];
    friendReadingsByUserId: Record<number, MockFriendReading[]>;
    friendCategoriesByUserId: Record<number, string[]>;
    friendStreaks: MockFriendStreak[];
    mfaEnabled: boolean;
    mfaValidCode: string;
    mfaBackupCodes: string[];
    sessions: MockAuthSession[];
    recoveryQuestionKey: string | null;
    recoveryAnswer: string | null;
    recoveryPhoneE164: string | null;
    recoveryPhoneVerified: boolean;
    recoveryPendingPhoneE164: string | null;
    recoveryValidOtp: string;
    requests: {
      method: string;
      path: string;
      body: unknown;
      captchaToken?: string | null;
    }[];
  };
  setSessionCookie: (active: boolean) => Promise<void>;
}

/**
 * Instala un simulador stateful completo de `/api/v1/*` sobre `page` y `context`,
 * manteniendo sincronizada la cookie `doly_session` para que `proxy.ts`,
 * `RouteAccessGuard`, `RequireAuth` y `AuthProvider` se comporten como en producción.
 */
/**
 * Los recorridos que el simulador da por vistos.
 *
 * Cuando se anade un recorrido nuevo, hay que anadirlo aqui: si no, su
 * recorrido aparecera solo en las pruebas y bloqueara la pantalla.
 */
const SEEN_TOURS = [
  "basics",
  "generate",
  "readings",
  "read",
  "profile",
  "glossary",
];

export async function attachMockBackend(
  page: Page,
  context: BrowserContext,
  baseURL: string,
  config: MockBackendConfig = {},
): Promise<MockBackendHandle> {
  const emailVerificationRequired = config.emailVerificationRequired ?? true;
  const accessRequestsEnabled = config.accessRequestsEnabled ?? false;
  const validVerificationToken =
    config.validVerificationToken ?? "valid-verify-token";
  const validResetToken = config.validResetToken ?? "valid-reset-token";
  const categoryDailyLimit = config.categoryDailyLimit ?? 20;

  // Por omision, el navegador de las pruebas se comporta como el de una
  // persona que **ya vio todos los recorridos**: si no, el modal de
  // bienvenida (o el recorrido de la pantalla en la que se esta) bloquearia
  // la app en cada prueba (es un <dialog> modal).
  //
  // Las pruebas del tour piden lo contrario con `initialTourSeen: false`.
  //
  // La version es alta a proposito: el recorrido se considera visto si la
  // version guardada es **igual o mayor** que la del codigo, asi que este
  // simulador no hay que tocarlo cada vez que el guion cambia.
  if (config.initialTourSeen ?? true) {
    await context.addInitScript((tourIds: string[]) => {
      try {
        const state: Record<string, unknown> = {};
        for (const tourId of tourIds) {
          state[tourId] = {
            status: "completed",
            version: 999,
            updatedAt: new Date().toISOString(),
          };
        }
        window.localStorage.setItem("doly.tour.v1", JSON.stringify(state));
      } catch {
        // Sin almacenamiento: da igual.
      }
    }, SEEN_TOURS);
  }

  const defaultUser: MockUserState = {
    id: 101,
    email: "student@example.com",
    fullName: "Ada Lovelace",
    role: "student",
    subscriptionTier: null,
    currentStreak: 3,
    lastStreakDate: "2026-11-13",
    emailVerifiedAt: "2026-11-13T00:00:00.000Z",
    mfaEnabled: Boolean(config.initialMfaEnabled ?? config.initialUser?.mfaEnabled),
    locale: "es",
    createdAt: "2026-11-01T00:00:00.000Z",
    ...config.initialUser,
  };

  const defaultCurrentSession: MockAuthSession = {
    id: 1,
    deviceLabel: "Chrome en Linux",
    ipAddress: "127.0.0.1",
    userAgent: "Mozilla/5.0 Chrome/126.0 Linux",
    createdAt: "2026-11-28T10:00:00.000Z",
    lastUsedAt: "2026-11-30T08:00:00.000Z",
    expiresAt: "2026-12-30T10:00:00.000Z",
    isCurrent: true,
  };

  const initialBackupCodes = config.initialMfaBackupCodes ?? [
    "ABCD-1234",
    "EFGH-5678",
    "JKLM-9012",
    "NPQR-3456",
    "STUV-7890",
    "WXYZ-2345",
    "BCDE-6789",
    "FGHI-0123",
  ];

  let nextReadingId =
    Math.max(100, ...(config.initialReadings ?? []).map((r) => r.id)) + 1;
  let nextExplanationId = 500;
  let nextAccessRequestId =
    Math.max(10, ...(config.initialAccessRequests ?? []).map((r) => r.id)) + 1;
  let nextFriendEntityId = 900;

  const seededAdminUsers: MockAdminUser[] =
    config.initialAdminUsers ??
    (config.initialAuthenticated
      ? [
          {
            id: defaultUser.id,
            email: defaultUser.email,
            fullName: defaultUser.fullName,
            role: defaultUser.role ?? "student",
            subscriptionTier: defaultUser.subscriptionTier,
            emailVerifiedAt: defaultUser.emailVerifiedAt,
            locale: defaultUser.locale,
            pendingRequestsCount: (config.initialAccessRequests ?? []).filter(
              (req) =>
                req.userId === defaultUser.id && req.status === "pending",
            ).length,
            createdAt: defaultUser.createdAt,
          },
        ]
      : []);

  const state: MockBackendHandle["state"] = {
    offline: false,
    user: config.initialAuthenticated ? defaultUser : null,
    sessionActive: Boolean(config.initialAuthenticated),
    accessRequestsEnabled,
    selectedLanguages: [...(config.initialSelectedLanguages ?? [])],
    selectedCategories: [...(config.initialSelectedCategories ?? [])],
    lastLanguageChangeAt: config.initialLastLanguageChangeAt ?? null,
    languageChangeCredits: config.initialLanguageChangeCredits ?? 0,
    readings: [...(config.initialReadings ?? [])],
    readingsCreatedToday: config.initialReadingsCreatedToday ?? 0,
    categoriesEvaluatedToday: [
      ...(config.initialCategoriesEvaluatedToday ?? []),
    ],
    explanations: [...(config.initialExplanations ?? [])],
    accessRequests: [...(config.initialAccessRequests ?? [])],
    adminUsers: seededAdminUsers,
    friends: [...(config.initialFriends ?? [])],
    incomingFriendRequests: [...(config.initialIncomingFriendRequests ?? [])],
    outgoingFriendRequests: [...(config.initialOutgoingFriendRequests ?? [])],
    friendInviteLinks: [...(config.initialFriendInviteLinks ?? [])],
    blockedUsers: [...(config.initialBlockedUsers ?? [])],
    friendReadingsByUserId: { ...(config.initialFriendReadingsByUserId ?? {}) },
    friendCategoriesByUserId: {
      ...(config.initialFriendCategoriesByUserId ?? {}),
    },
    friendStreaks: [...(config.initialFriendStreaks ?? [])],
    mfaEnabled: Boolean(config.initialMfaEnabled ?? defaultUser.mfaEnabled),
    mfaValidCode: config.initialMfaValidCode ?? "123456",
    mfaBackupCodes: [...initialBackupCodes],
    sessions: config.initialSessions
      ? [...config.initialSessions]
      : config.initialAuthenticated
        ? [defaultCurrentSession]
        : [],
    recoveryQuestionKey: config.initialRecoveryQuestionKey ?? null,
    recoveryAnswer: config.initialRecoveryAnswer ?? null,
    recoveryPhoneE164: config.initialRecoveryPhoneE164 ?? null,
    recoveryPhoneVerified: Boolean(config.initialRecoveryPhoneE164),
    recoveryPendingPhoneE164: null,
    recoveryValidOtp: config.recoveryValidOtp ?? "654321",
    requests: [],
  };

  const validResetTokens = new Set<string>([validResetToken]);
  const recoveryHasLocalPassword = config.initialRecoveryHasLocalPassword ?? true;
  const recoveryPhoneAvailable = config.recoveryPhoneChannelsAvailable ?? true;
  const recoveryPhoneProviderMode =
    config.recoveryPhoneProviderMode ?? (recoveryPhoneAvailable ? "mock" : "disabled");
  const maskPhone = (phone: string | null): string | null => {
    if (!phone) return null;
    if (phone.length <= 6) return "****";
    return `${phone.slice(0, 3)}${"*".repeat(Math.max(4, phone.length - 7))}${phone.slice(-4)}`;
  };
  let nextRecoveryResetSeq = 1;

  const urlObj = new URL(baseURL);

  const setSessionCookie = async (active: boolean) => {
    state.sessionActive = active;
    if (active) {
      await context.addCookies([
        {
          name: "doly_session",
          value: "1",
          domain: urlObj.hostname,
          path: "/",
          httpOnly: false,
          sameSite: "Lax",
        },
      ]);
    } else {
      await context.clearCookies({ name: "doly_session" });
    }
  };

  if (config.initialAuthenticated) {
    await setSessionCookie(true);
  } else {
    await setSessionCookie(false);
  }

  const getActivePlan = () =>
    PLAN_CATALOG.find((p) => p.id === state.user?.subscriptionTier) ?? null;

  const buildLanguagesDto = () => {
    const plan = getActivePlan();
    const maxLanguages = plan?.maxLanguages ?? 1;
    const isUnlimited = plan?.id === "dolly_pro";
    const active = isUnlimited
      ? (["es", "en", "fr", "it"] as TargetLanguageCode[])
      : state.selectedLanguages.slice(0, maxLanguages);
    const now = Date.now();
    const lastMs = state.lastLanguageChangeAt
      ? new Date(state.lastLanguageChangeAt).getTime()
      : null;
    const canChangeFree =
      isUnlimited ||
      lastMs === null ||
      now - lastMs >= 365 * 24 * 60 * 60 * 1000;
    const nextFreeChangeAt =
      !canChangeFree && lastMs !== null
        ? new Date(lastMs + 365 * 24 * 60 * 60 * 1000).toISOString()
        : null;

    return {
      catalog: LANGUAGE_CATALOG,
      selected: [...state.selectedLanguages],
      active,
      maxLanguages,
      canChangeFree,
      nextFreeChangeAt,
      lastLanguageChangeAt: state.lastLanguageChangeAt,
      languageChangeCredits: state.languageChangeCredits,
    };
  };

  const buildSubscriptionDto = () => {
    const plan = getActivePlan();
    return {
      hasSubscription: Boolean(plan),
      tier: plan?.id ?? null,
      plan,
      usage: {
        categoriesCount: state.selectedCategories.length,
        categoriesLimit: plan?.maxCategories ?? null,
        languagesCount: state.selectedLanguages.length,
        languagesLimit: plan?.maxLanguages ?? null,
        readingsCreatedToday: state.readingsCreatedToday,
        readingsLimit: plan?.dailyReadingsLimit ?? null,
        readingsRemainingToday:
          plan?.dailyReadingsLimit == null
            ? null
            : Math.max(0, plan.dailyReadingsLimit - state.readingsCreatedToday),
        questionsAskedToday: 0,
        questionsLimit: plan?.dailyQuestionsLimit ?? null,
        questionsRemainingToday: plan?.dailyQuestionsLimit ?? null,
      },
    };
  };

  await context.route("**/api/v1/**", async (route) => {
    if (state.offline) {
      await route.abort("internetdisconnected");
      return;
    }

    const req = route.request();
    const method = req.method().toUpperCase();
    const reqUrl = new URL(req.url());
    const apiPath = reqUrl.pathname.replace(/^\/api\/v1/, "");

    let parsedBody: unknown = null;
    try {
      const text = req.postData();
      if (text) parsedBody = JSON.parse(text);
    } catch {
      parsedBody = req.postData();
    }
    state.requests.push({
      method,
      path: apiPath,
      body: parsedBody,
      captchaToken: req.headers()["x-captcha-token"] ?? null,
    });

    if (apiPath === "/security/captcha/config" && method === "GET") {
      const captchaCfg = config.captchaConfig ?? {
        enabled: false,
        provider: "disabled",
        siteKey: null,
        appearance: "interaction-only",
      };
      return okResponse(route, {
        enabled: captchaCfg.enabled,
        provider: captchaCfg.provider ?? (captchaCfg.enabled ? "turnstile" : "disabled"),
        siteKey: captchaCfg.siteKey ?? null,
        appearance: captchaCfg.appearance ?? "interaction-only",
      });
    }

    if (apiPath === "/subscriptions/plans" && method === "GET") {
      return okResponse(route, [...PLAN_CATALOG]);
    }

    if (apiPath === "/billing/config" && method === "GET") {
      const isStripe = config.billingProvider === "stripe";
      return okResponse(route, {
        provider: isStripe ? "stripe" : "manual",
        publishableKey: isStripe ? "pk_test_123" : null,
        currency: "mxn",
        uiMode: "custom",
        plans: [
          {
            tier: "dolly",
            isFree: true,
            checkoutRequired: false,
            amountCents: 0,
            currency: "mxn",
            interval: null,
          },
          {
            tier: "dolly_plus",
            isFree: false,
            checkoutRequired: isStripe,
            amountCents: isStripe ? 9900 : null,
            currency: "mxn",
            interval: "month",
          },
          {
            tier: "dolly_pro",
            isFree: false,
            checkoutRequired: isStripe,
            amountCents: isStripe ? 19900 : null,
            currency: "mxn",
            interval: "month",
          },
        ],
        languageUnlock: {
          checkoutRequired: isStripe,
          amountCents: isStripe ? 4900 : null,
          currency: "mxn",
        },
      });
    }

    if (apiPath === "/billing/checkout/subscription" && method === "POST") {
      if (!state.sessionActive || !state.user) {
        return errorResponse(
          route,
          401,
          "AUTH_UNAUTHORIZED",
          "Authentication required",
        );
      }
      if (config.captchaConfig?.enabled && !req.headers()["x-captcha-token"]) {
        return errorResponse(
          route,
          400,
          "CAPTCHA_REQUIRED",
          "Captcha token required",
        );
      }
      const body = (parsedBody ?? {}) as {
        tier?: "dolly_plus" | "dolly_pro";
        uiMode?: "custom" | "hosted";
      };
      return okResponse(
        route,
        {
          sessionId: "cs_test_e2e_1",
          clientSecret: "cs_test_secret_1",
          url: null,
          publishableKey: "pk_test_123",
          uiMode: body.uiMode ?? "custom",
          tier: body.tier ?? "dolly_plus",
        },
        201,
      );
    }

    if (apiPath === "/auth/oauth/providers" && method === "GET") {
      return okResponse(route, {
        providers: config.oauthProviders ?? [
          { provider: "google", enabled: false },
          { provider: "microsoft", enabled: false },
        ],
      });
    }

    if (apiPath === "/auth/register" && method === "POST") {
      const body = (parsedBody ?? {}) as {
        email?: string;
        fullName?: string;
        firstName?: string;
        lastName?: string;
        locale?: "es" | "en";
      };
      const resolvedFullName =
        body.fullName?.trim() ||
        [body.firstName, body.lastName].filter(Boolean).join(" ").trim() ||
        "Nuevo Estudiante";
      state.user = {
        ...defaultUser,
        id: 201,
        email: body.email ?? "new@example.com",
        fullName: resolvedFullName,
        subscriptionTier: null,
        emailVerifiedAt: emailVerificationRequired
          ? null
          : "2026-11-13T00:00:00.000Z",
        locale: body.locale ?? "es",
      };
      state.selectedLanguages = [];
      state.selectedCategories = [];
      await setSessionCookie(!emailVerificationRequired);

      return okResponse(
        route,
        {
          user: state.user,
          authenticated: !emailVerificationRequired,
          emailVerificationRequired,
        },
        201,
      );
    }

    if (apiPath === "/auth/login" && method === "POST") {
      if (!state.user) {
        return errorResponse(
          route,
          401,
          "AUTH_INVALID_CREDENTIALS",
          "Invalid credentials",
        );
      }
      if (emailVerificationRequired && !state.user.emailVerifiedAt) {
        return errorResponse(
          route,
          403,
          "AUTH_EMAIL_NOT_VERIFIED",
          "Debes confirmar tu correo antes de iniciar sesión.",
        );
      }
      if (state.mfaEnabled) {
        await setSessionCookie(false);
        return okResponse(route, {
          user: { ...state.user, mfaEnabled: true },
          authenticated: false,
          mfaRequired: true,
          mfaChallengeToken: "mock-mfa-challenge-token",
        });
      }
      if (state.sessions.length === 0) {
        state.sessions.push({ ...defaultCurrentSession });
      }
      await setSessionCookie(true);
      return okResponse(route, {
        user: { ...state.user, mfaEnabled: state.mfaEnabled },
        authenticated: true,
        mfaRequired: false,
        expiresIn: 300,
      });
    }

    if (apiPath === "/auth/mfa/verify" && method === "POST") {
      const body = (parsedBody ?? {}) as {
        challengeToken?: string;
        code?: string;
      };
      if (
        !state.user ||
        !state.mfaEnabled ||
        (body.challengeToken && body.challengeToken !== "mock-mfa-challenge-token")
      ) {
        return errorResponse(
          route,
          401,
          "AUTH_MFA_CHALLENGE_INVALID",
          "Invalid MFA challenge",
        );
      }
      const normalizedCode = (body.code ?? "").trim().toUpperCase().replace(/[\s-]+/g, "");
      const validTotpNormalized = state.mfaValidCode.trim().toUpperCase().replace(/[\s-]+/g, "");
      const backupIdx = state.mfaBackupCodes.findIndex(
        (c) => c.trim().toUpperCase().replace(/[\s-]+/g, "") === normalizedCode,
      );
      if (normalizedCode !== validTotpNormalized && backupIdx === -1) {
        return errorResponse(
          route,
          401,
          "AUTH_MFA_INVALID_CODE",
          "Invalid verification code",
        );
      }
      if (backupIdx !== -1) {
        state.mfaBackupCodes.splice(backupIdx, 1);
      }
      if (state.sessions.length === 0) {
        state.sessions.push({ ...defaultCurrentSession });
      }
      await setSessionCookie(true);
      return okResponse(route, {
        user: { ...state.user, mfaEnabled: true },
        authenticated: true,
        mfaRequired: false,
        expiresIn: 300,
      });
    }

    if (apiPath === "/auth/verify-email" && method === "POST") {
      const body = (parsedBody ?? {}) as { token?: string };
      if (!body.token || body.token !== validVerificationToken) {
        return errorResponse(
          route,
          400,
          "AUTH_EMAIL_TOKEN_INVALID",
          "Token de verificación inválido o expirado.",
        );
      }
      state.user = {
        ...(state.user ?? defaultUser),
        emailVerifiedAt: "2026-11-13T01:00:00.000Z",
      };
      await setSessionCookie(true);
      return okResponse(route, {
        emailVerified: true,
        user: state.user,
        authenticated: true,
        expiresIn: 300,
      });
    }

    if (apiPath === "/auth/resend-verification" && method === "POST") {
      return okResponse(route, { emailSent: true });
    }

    if (apiPath === "/auth/forgot-password" && method === "POST") {
      return okResponse(route, { emailSent: true });
    }

    if (apiPath === "/auth/recovery/options" && method === "POST") {
      const phoneReady =
        recoveryHasLocalPassword &&
        recoveryPhoneAvailable &&
        Boolean(state.recoveryPhoneE164 && state.recoveryPhoneVerified);
      return okResponse(route, {
        email: true,
        securityQuestion: Boolean(
          recoveryHasLocalPassword &&
            state.recoveryQuestionKey &&
            state.recoveryAnswer,
        ),
        securityQuestionKey:
          recoveryHasLocalPassword &&
          state.recoveryQuestionKey &&
          state.recoveryAnswer
            ? state.recoveryQuestionKey
            : null,
        sms: phoneReady,
        voice: phoneReady,
        maskedPhone: phoneReady ? maskPhone(state.recoveryPhoneE164) : null,
        phoneChannelsAvailable: recoveryPhoneAvailable,
      });
    }

    if (
      apiPath === "/auth/recovery/security-question/verify" &&
      method === "POST"
    ) {
      const body = (parsedBody ?? {}) as { answer?: string };
      const normalized = (body.answer ?? "").trim().toLowerCase();
      if (!state.recoveryAnswer || normalized !== state.recoveryAnswer) {
        return errorResponse(
          route,
          401,
          "AUTH_RECOVERY_INVALID_ANSWER",
          "Invalid security answer",
        );
      }
      const token = `recovery-question-reset-${nextRecoveryResetSeq++}`;
      validResetTokens.add(token);
      return okResponse(route, { resetToken: token, expiresInMinutes: 15 });
    }

    if (apiPath === "/auth/recovery/phone/request" && method === "POST") {
      const body = (parsedBody ?? {}) as { channel?: "sms" | "voice" };
      if (!recoveryPhoneAvailable) {
        return errorResponse(
          route,
          503,
          "AUTH_RECOVERY_CHANNEL_UNAVAILABLE",
          "Phone channels unavailable",
        );
      }
      return okResponse(route, {
        sent: true,
        channel: body.channel ?? "sms",
        maskedPhone: state.recoveryPhoneVerified
          ? maskPhone(state.recoveryPhoneE164)
          : null,
        expiresInMinutes: 10,
        ...(recoveryPhoneProviderMode === "mock" && state.recoveryPhoneVerified
          ? { devCode: state.recoveryValidOtp }
          : {}),
      });
    }

    if (apiPath === "/auth/recovery/phone/verify" && method === "POST") {
      const body = (parsedBody ?? {}) as { code?: string };
      if (
        !state.recoveryPhoneVerified ||
        (body.code ?? "").trim() !== state.recoveryValidOtp
      ) {
        return errorResponse(
          route,
          401,
          "AUTH_RECOVERY_OTP_INVALID",
          "Invalid OTP code",
        );
      }
      const token = `recovery-phone-reset-${nextRecoveryResetSeq++}`;
      validResetTokens.add(token);
      return okResponse(route, { resetToken: token, expiresInMinutes: 15 });
    }

    if (apiPath === "/auth/reset-password" && method === "POST") {
      const body = (parsedBody ?? {}) as { token?: string };
      if (!body.token || !validResetTokens.has(body.token)) {
        return errorResponse(
          route,
          400,
          "AUTH_EMAIL_TOKEN_INVALID",
          "Enlace inválido o expirado.",
        );
      }
      validResetTokens.delete(body.token);
      await setSessionCookie(false);
      return okResponse(route, { passwordUpdated: true });
    }

    if (apiPath === "/auth/refresh" && method === "POST") {
      if (!state.sessionActive) {
        await setSessionCookie(false);
        return errorResponse(
          route,
          401,
          "AUTH_TOKEN_INVALID",
          "Refresh token revoked",
        );
      }
      return okResponse(route, { authenticated: true, expiresIn: 300 });
    }

    if (apiPath === "/auth/logout" && method === "POST") {
      await setSessionCookie(false);
      return okResponse(route, null);
    }

    if (apiPath === "/auth/logout-all" && method === "POST") {
      state.sessions = [];
      await setSessionCookie(false);
      return okResponse(route, null);
    }

    const publicInvitePreviewMatch = /^\/friends\/invite-links\/([^/]+)$/.exec(
      apiPath,
    );
    if (publicInvitePreviewMatch && method === "GET") {
      const token = decodeURIComponent(publicInvitePreviewMatch[1]);
      if (token.length < 32 || token.length > 256) {
        return errorResponse(
          route,
          400,
          "VALIDATION_ERROR",
          "token must be longer than or equal to 32 characters",
        );
      }
      const link = state.friendInviteLinks.find((item) => item.token === token);
      if (!link) {
        return okResponse(route, {
          inviterName: "",
          valid: false,
          expiresAt: null,
          alreadyFriends: false,
        });
      }
      const valid =
        !link.revokedAt &&
        new Date(link.expiresAt).getTime() > Date.now() &&
        (link.maxUses === null || link.usesCount < link.maxUses);
      const alreadyFriends =
        state.sessionActive &&
        state.user &&
        link.inviterUserId !== state.user.id
          ? state.friends.some((f) => f.friend.id === link.inviterUserId)
          : false;
      return okResponse(route, {
        inviterName: link.inviterName,
        valid,
        expiresAt: link.expiresAt,
        alreadyFriends,
      });
    }

    if (!state.sessionActive || !state.user) {
      return errorResponse(
        route,
        401,
        "AUTH_UNAUTHORIZED",
        "Authentication required",
      );
    }

    if (apiPath === "/auth/me" && method === "GET") {
      return okResponse(route, {
        ...state.user,
        mfaEnabled: state.mfaEnabled,
        role: state.user.role ?? "student",
      });
    }

    if (apiPath === "/auth/mfa/status" && method === "GET") {
      return okResponse(route, {
        enabled: state.mfaEnabled,
        enabledAt: state.mfaEnabled ? "2026-11-29T12:00:00.000Z" : null,
        backupCodesRemaining: state.mfaEnabled ? state.mfaBackupCodes.length : 0,
      });
    }

    if (apiPath === "/auth/mfa/setup" && method === "POST") {
      if (state.mfaEnabled) {
        return errorResponse(
          route,
          409,
          "AUTH_MFA_ALREADY_ENABLED",
          "MFA already enabled",
        );
      }
      const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
      return okResponse(route, {
        secret,
        otpauthUrl: `otpauth://totp/DolyNation:${encodeURIComponent(state.user.email)}?secret=${secret}&issuer=DolyNation`,
        issuer: "DolyNation",
        accountName: state.user.email,
      });
    }

    if (apiPath === "/auth/mfa/confirm" && method === "POST") {
      const body = (parsedBody ?? {}) as { code?: string };
      if ((body.code ?? "").trim() !== state.mfaValidCode) {
        return errorResponse(
          route,
          401,
          "AUTH_MFA_INVALID_CODE",
          "Invalid TOTP code",
        );
      }
      state.mfaEnabled = true;
      state.user.mfaEnabled = true;
      state.mfaBackupCodes = [
        "ABCD-1234",
        "EFGH-5678",
        "JKLM-9012",
        "NPQR-3456",
        "STUV-7890",
        "WXYZ-2345",
        "BCDE-6789",
        "FGHI-0123",
      ];
      return okResponse(route, {
        enabled: true,
        backupCodes: [...state.mfaBackupCodes],
      });
    }

    if (apiPath === "/auth/mfa/backup-codes/regenerate" && method === "POST") {
      const body = (parsedBody ?? {}) as { code?: string };
      if (!state.mfaEnabled) {
        return errorResponse(
          route,
          400,
          "AUTH_MFA_NOT_ENABLED",
          "MFA not enabled",
        );
      }
      if ((body.code ?? "").trim() !== state.mfaValidCode) {
        return errorResponse(
          route,
          401,
          "AUTH_MFA_INVALID_CODE",
          "Invalid TOTP code",
        );
      }
      state.mfaBackupCodes = [
        "RGEN-1111",
        "RGEN-2222",
        "RGEN-3333",
        "RGEN-4444",
        "RGEN-5555",
        "RGEN-6666",
        "RGEN-7777",
        "RGEN-8888",
      ];
      return okResponse(route, {
        backupCodes: [...state.mfaBackupCodes],
      });
    }

    if (apiPath === "/auth/mfa/disable" && method === "POST") {
      const body = (parsedBody ?? {}) as { code?: string };
      if (!state.mfaEnabled) {
        return errorResponse(
          route,
          400,
          "AUTH_MFA_NOT_ENABLED",
          "MFA not enabled",
        );
      }
      if ((body.code ?? "").trim() !== state.mfaValidCode) {
        return errorResponse(
          route,
          401,
          "AUTH_MFA_INVALID_CODE",
          "Invalid TOTP code",
        );
      }
      state.mfaEnabled = false;
      state.user.mfaEnabled = false;
      state.mfaBackupCodes = [];
      return okResponse(route, { enabled: false });
    }

    if (apiPath === "/auth/recovery/status" && method === "GET") {
      return okResponse(route, {
        hasLocalPassword: recoveryHasLocalPassword,
        emailRecoveryAvailable: recoveryHasLocalPassword,
        securityQuestionConfigured: Boolean(
          state.recoveryQuestionKey && state.recoveryAnswer,
        ),
        securityQuestionKey: state.recoveryQuestionKey,
        securityQuestionUpdatedAt: state.recoveryQuestionKey
          ? "2026-11-30T10:00:00.000Z"
          : null,
        phoneConfigured: Boolean(
          state.recoveryPhoneE164 && state.recoveryPhoneVerified,
        ),
        maskedPhone: state.recoveryPhoneVerified
          ? maskPhone(state.recoveryPhoneE164)
          : null,
        phoneVerifiedAt: state.recoveryPhoneVerified
          ? "2026-11-30T10:05:00.000Z"
          : null,
        phoneChannelsAvailable: recoveryPhoneAvailable,
        phoneProviderMode: recoveryPhoneProviderMode,
      });
    }

    if (apiPath === "/auth/recovery/security-question" && method === "POST") {
      const body = (parsedBody ?? {}) as {
        questionKey?: string;
        answer?: string;
      };
      state.recoveryQuestionKey = body.questionKey ?? "first_pet";
      state.recoveryAnswer = (body.answer ?? "").trim().toLowerCase();
      return okResponse(route, {
        hasLocalPassword: recoveryHasLocalPassword,
        emailRecoveryAvailable: recoveryHasLocalPassword,
        securityQuestionConfigured: true,
        securityQuestionKey: state.recoveryQuestionKey,
        securityQuestionUpdatedAt: "2026-11-30T10:00:00.000Z",
        phoneConfigured: Boolean(
          state.recoveryPhoneE164 && state.recoveryPhoneVerified,
        ),
        maskedPhone: state.recoveryPhoneVerified
          ? maskPhone(state.recoveryPhoneE164)
          : null,
        phoneVerifiedAt: state.recoveryPhoneVerified
          ? "2026-11-30T10:05:00.000Z"
          : null,
        phoneChannelsAvailable: recoveryPhoneAvailable,
        phoneProviderMode: recoveryPhoneProviderMode,
      });
    }

    if (
      apiPath === "/auth/recovery/security-question/remove" &&
      method === "POST"
    ) {
      state.recoveryQuestionKey = null;
      state.recoveryAnswer = null;
      return okResponse(route, {
        hasLocalPassword: recoveryHasLocalPassword,
        emailRecoveryAvailable: recoveryHasLocalPassword,
        securityQuestionConfigured: false,
        securityQuestionKey: null,
        securityQuestionUpdatedAt: null,
        phoneConfigured: Boolean(
          state.recoveryPhoneE164 && state.recoveryPhoneVerified,
        ),
        maskedPhone: state.recoveryPhoneVerified
          ? maskPhone(state.recoveryPhoneE164)
          : null,
        phoneVerifiedAt: state.recoveryPhoneVerified
          ? "2026-11-30T10:05:00.000Z"
          : null,
        phoneChannelsAvailable: recoveryPhoneAvailable,
        phoneProviderMode: recoveryPhoneProviderMode,
      });
    }

    if (apiPath === "/auth/recovery/phone/start" && method === "POST") {
      const body = (parsedBody ?? {}) as {
        phoneE164?: string;
        channel?: "sms" | "voice";
      };
      if (!recoveryPhoneAvailable) {
        return errorResponse(
          route,
          503,
          "AUTH_RECOVERY_CHANNEL_UNAVAILABLE",
          "Phone channels unavailable",
        );
      }
      state.recoveryPendingPhoneE164 = body.phoneE164 ?? "+525512345678";
      return okResponse(route, {
        sent: true,
        channel: body.channel ?? "sms",
        maskedPhone: maskPhone(state.recoveryPendingPhoneE164),
        expiresInMinutes: 10,
        ...(recoveryPhoneProviderMode === "mock"
          ? { devCode: state.recoveryValidOtp }
          : {}),
      });
    }

    if (apiPath === "/auth/recovery/phone/confirm" && method === "POST") {
      const body = (parsedBody ?? {}) as { code?: string };
      if ((body.code ?? "").trim() !== state.recoveryValidOtp) {
        return errorResponse(
          route,
          401,
          "AUTH_RECOVERY_OTP_INVALID",
          "Invalid OTP code",
        );
      }
      state.recoveryPhoneE164 =
        state.recoveryPendingPhoneE164 ?? state.recoveryPhoneE164;
      state.recoveryPendingPhoneE164 = null;
      state.recoveryPhoneVerified = true;
      return okResponse(route, {
        hasLocalPassword: recoveryHasLocalPassword,
        emailRecoveryAvailable: recoveryHasLocalPassword,
        securityQuestionConfigured: Boolean(
          state.recoveryQuestionKey && state.recoveryAnswer,
        ),
        securityQuestionKey: state.recoveryQuestionKey,
        securityQuestionUpdatedAt: state.recoveryQuestionKey
          ? "2026-11-30T10:00:00.000Z"
          : null,
        phoneConfigured: true,
        maskedPhone: maskPhone(state.recoveryPhoneE164),
        phoneVerifiedAt: "2026-11-30T10:05:00.000Z",
        phoneChannelsAvailable: recoveryPhoneAvailable,
        phoneProviderMode: recoveryPhoneProviderMode,
      });
    }

    if (apiPath === "/auth/recovery/phone/remove" && method === "POST") {
      state.recoveryPhoneE164 = null;
      state.recoveryPhoneVerified = false;
      state.recoveryPendingPhoneE164 = null;
      return okResponse(route, {
        hasLocalPassword: recoveryHasLocalPassword,
        emailRecoveryAvailable: recoveryHasLocalPassword,
        securityQuestionConfigured: Boolean(
          state.recoveryQuestionKey && state.recoveryAnswer,
        ),
        securityQuestionKey: state.recoveryQuestionKey,
        securityQuestionUpdatedAt: state.recoveryQuestionKey
          ? "2026-11-30T10:00:00.000Z"
          : null,
        phoneConfigured: false,
        maskedPhone: null,
        phoneVerifiedAt: null,
        phoneChannelsAvailable: recoveryPhoneAvailable,
        phoneProviderMode: recoveryPhoneProviderMode,
      });
    }

    if (apiPath === "/auth/sessions" && method === "GET") {
      return okResponse(route, {
        sessions: [...state.sessions],
      });
    }

    const revokeSessionMatch = /^\/auth\/sessions\/(\d+)$/.exec(apiPath);
    if (revokeSessionMatch && method === "DELETE") {
      const sessionId = Number(revokeSessionMatch[1]);
      const target = state.sessions.find((s) => s.id === sessionId);
      if (!target) {
        return errorResponse(
          route,
          404,
          "RESOURCE_NOT_FOUND",
          "Session not found",
        );
      }
      state.sessions = state.sessions.filter((s) => s.id !== sessionId);
      if (target.isCurrent) {
        await setSessionCookie(false);
      }
      return okResponse(route, {
        revoked: true,
        sessionId: target.id,
        isCurrentSession: target.isCurrent,
      });
    }

    if (apiPath.startsWith("/admin")) {
      if ((state.user.role ?? "student") !== "admin") {
        return errorResponse(
          route,
          403,
          "RESOURCE_FORBIDDEN",
          "Admin role required",
        );
      }

      if (apiPath === "/admin/categories" && method === "GET") {
        return okResponse(route, []);
      }

      if (apiPath === "/admin/users" && method === "GET") {
        const usersWithPending = state.adminUsers.map((entry) => ({
          ...entry,
          pendingRequestsCount: state.accessRequests.filter(
            (r) => r.userId === entry.id && r.status === "pending",
          ).length,
        }));
        return okResponse(route, usersWithPending);
      }

      const userDetailMatch = /^\/admin\/users\/(\d+)$/.exec(apiPath);
      if (userDetailMatch && method === "GET") {
        const userId = Number(userDetailMatch[1]);
        const found = state.adminUsers.find((entry) => entry.id === userId);
        if (!found) {
          return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
        }
        const userRequests = state.accessRequests.filter(
          (r) => r.userId === userId,
        );
        return okResponse(route, {
          user: {
            ...found,
            pendingRequestsCount: userRequests.filter(
              (r) => r.status === "pending",
            ).length,
          },
          requests: userRequests,
        });
      }

      if (apiPath === "/admin/requests" && method === "GET") {
        return okResponse(route, [...state.accessRequests]);
      }

      const approveMatch = /^\/admin\/requests\/(\d+)\/approve$/.exec(apiPath);
      if (approveMatch && method === "POST") {
        const reqId = Number(approveMatch[1]);
        const target = state.accessRequests.find((r) => r.id === reqId);
        if (!target) {
          return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
        }
        if (target.status !== "pending") {
          return errorResponse(
            route,
            409,
            "ACCESS_REQUEST_ALREADY_REVIEWED",
            "Already reviewed",
          );
        }
        const nowIso = new Date().toISOString();
        target.status = "approved";
        target.reviewedByUserId = state.user.id;
        target.reviewedAt = nowIso;
        target.updatedAt = nowIso;

        if (target.requestType === "subscription" && target.requestedTier) {
          target.userCurrentTier = target.requestedTier;
          state.adminUsers = state.adminUsers.map((u) =>
            u.id === target.userId
              ? { ...u, subscriptionTier: target.requestedTier }
              : u,
          );
          if (state.user.id === target.userId) {
            state.user = {
              ...state.user,
              subscriptionTier: target.requestedTier,
            };
          }
        } else if (target.requestType === "language_unlock") {
          state.languageChangeCredits += 1;
        }

        return okResponse(route, {
          request: { ...target },
          emailSent: true,
        });
      }

      const rejectMatch = /^\/admin\/requests\/(\d+)\/reject$/.exec(apiPath);
      if (rejectMatch && method === "POST") {
        const reqId = Number(rejectMatch[1]);
        const body = (parsedBody ?? {}) as { reason?: string };
        const cleanReason = body.reason?.trim() ?? "";
        if (cleanReason.length < 5) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            "Rejection reason must be at least 5 characters.",
          );
        }
        const target = state.accessRequests.find((r) => r.id === reqId);
        if (!target) {
          return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
        }
        if (target.status !== "pending") {
          return errorResponse(
            route,
            409,
            "ACCESS_REQUEST_ALREADY_REVIEWED",
            "Already reviewed",
          );
        }
        const nowIso = new Date().toISOString();
        target.status = "rejected";
        target.rejectionReason = cleanReason;
        target.reviewedByUserId = state.user.id;
        target.reviewedAt = nowIso;
        target.updatedAt = nowIso;

        return okResponse(route, {
          request: { ...target },
          emailSent: true,
        });
      }
    }

    if ((state.user.role ?? "student") === "admin") {
      return errorResponse(
        route,
        403,
        "RESOURCE_FORBIDDEN",
        "Admin accounts are isolated to administrative endpoints.",
      );
    }

    if (apiPath === "/access-requests/me" && method === "GET") {
      const mine = state.accessRequests.filter(
        (r) => r.userId === state.user?.id,
      );
      return okResponse(route, {
        enabled: state.accessRequestsEnabled,
        requests: mine,
        pendingSubscriptionRequest:
          mine.find(
            (r) => r.requestType === "subscription" && r.status === "pending",
          ) ?? null,
        pendingLanguageUnlockRequest:
          mine.find(
            (r) =>
              r.requestType === "language_unlock" && r.status === "pending",
          ) ?? null,
      });
    }

    if (apiPath === "/access-requests" && method === "POST") {
      if (!state.accessRequestsEnabled) {
        return errorResponse(
          route,
          403,
          "ACCESS_REQUESTS_DISABLED",
          "Access requests are disabled.",
        );
      }
      const body = (parsedBody ?? {}) as {
        type?: AccessRequestType;
        tier?: SubscriptionTier;
        message?: string;
      };
      const reqType = body.type;
      if (
        !reqType ||
        (reqType !== "subscription" && reqType !== "language_unlock")
      ) {
        return errorResponse(route, 400, "VALIDATION_ERROR", "Invalid type");
      }
      if (
        state.accessRequests.some(
          (r) =>
            r.userId === state.user?.id &&
            r.requestType === reqType &&
            r.status === "pending",
        )
      ) {
        return errorResponse(
          route,
          409,
          "ACCESS_REQUEST_ALREADY_PENDING",
          "Pending request already exists.",
        );
      }
      const nowIso = new Date().toISOString();
      const created: MockAccessRequest = {
        id: nextAccessRequestId++,
        userId: state.user.id,
        userEmail: state.user.email,
        userFullName: state.user.fullName,
        userLocale: state.user.locale,
        userEmailVerifiedAt: state.user.emailVerifiedAt,
        userCurrentTier: state.user.subscriptionTier,
        requestType: reqType,
        requestedTier:
          reqType === "subscription" ? (body.tier ?? "dolly") : null,
        currentTier: state.user.subscriptionTier,
        userMessage: body.message?.trim() || null,
        status: "pending",
        rejectionReason: null,
        reviewedByUserId: null,
        reviewedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      state.accessRequests.unshift(created);
      return okResponse(route, created, 201);
    }

    const cancelReqMatch = /^\/access-requests\/(\d+)$/.exec(apiPath);
    if (cancelReqMatch && method === "DELETE") {
      const reqId = Number(cancelReqMatch[1]);
      const target = state.accessRequests.find(
        (r) => r.id === reqId && r.userId === state.user?.id,
      );
      if (!target) {
        return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
      }
      target.status = "cancelled";
      target.updatedAt = new Date().toISOString();
      return okResponse(route, { ...target });
    }

    if (apiPath === "/user/profile" && method === "GET") {
      return okResponse(route, {
        ...state.user,
        selectedLanguages: [...state.selectedLanguages],
      });
    }

    if (apiPath === "/user/profile" && method === "PATCH") {
      const body = (parsedBody ?? {}) as { fullName?: string };
      state.user = {
        ...state.user,
        fullName: body.fullName ?? state.user.fullName,
      };
      return okResponse(route, {
        ...state.user,
        selectedLanguages: [...state.selectedLanguages],
      });
    }

    if (apiPath === "/user/streak" && method === "GET") {
      const daysParam = Number(reqUrl.searchParams.get("days") ?? "7");
      const windowLength =
        Number.isFinite(daysParam) && daysParam > 0
          ? Math.min(365, Math.floor(daysParam))
          : 7;
      const activeStreak = Math.max(
        0,
        Math.min(windowLength, state.user?.currentStreak ?? 0),
      );
      const days = Array.from({ length: windowLength }, (_, idx) =>
        idx >= windowLength - activeStreak ? 1 : 0,
      );
      return okResponse(route, { days, count: days.length });
    }

    if (apiPath === "/user/subscription" && method === "GET") {
      return okResponse(route, buildSubscriptionDto());
    }

    if (apiPath === "/user/subscription" && method === "POST") {
      if (state.accessRequestsEnabled) {
        return errorResponse(
          route,
          403,
          "ACCESS_REQUEST_REQUIRED",
          "Waitlist enabled: submit an access request.",
        );
      }
      const body = (parsedBody ?? {}) as { tier?: SubscriptionTier };
      if (!body.tier || !PLAN_CATALOG.some((p) => p.id === body.tier)) {
        return errorResponse(route, 400, "VALIDATION_ERROR", "Invalid plan");
      }
      state.user = { ...state.user, subscriptionTier: body.tier };
      return okResponse(route, buildSubscriptionDto());
    }

    // All endpoints below require active subscription (T1)
    const activePlan = getActivePlan();
    if (!activePlan) {
      return errorResponse(
        route,
        403,
        "SUBSCRIPTION_REQUIRED",
        "Debes seleccionar un plan antes de usar la plataforma.",
      );
    }

    if (apiPath === "/settings/languages" && method === "GET") {
      return okResponse(route, buildLanguagesDto());
    }

    if (apiPath === "/settings/languages" && method === "PUT") {
      const body = (parsedBody ?? {}) as { languages?: TargetLanguageCode[] };
      const requested = Array.from(new Set(body.languages ?? []));
      if (requested.length === 0) {
        return errorResponse(
          route,
          400,
          "VALIDATION_ERROR",
          "Select at least one language",
        );
      }
      if (requested.length > activePlan.maxLanguages) {
        return errorResponse(
          route,
          400,
          "SUBSCRIPTION_LANGUAGE_LIMIT_EXCEEDED",
          `Plan ${activePlan.name} allows at most ${activePlan.maxLanguages} language(s).`,
        );
      }

      const saved = state.selectedLanguages;
      const nowIso = new Date().toISOString();

      if (saved.length === 0) {
        state.selectedLanguages = requested;
        state.lastLanguageChangeAt = nowIso;
        return okResponse(route, buildLanguagesDto());
      }

      const isUnlimited = activePlan.id === "dolly_pro";
      const removedAnySaved = saved.some((code) => !requested.includes(code));

      if (isUnlimited || !removedAnySaved) {
        state.selectedLanguages = requested;
        if (isUnlimited) {
          state.lastLanguageChangeAt = nowIso;
        }
        return okResponse(route, buildLanguagesDto());
      }

      const dto = buildLanguagesDto();
      if (!dto.canChangeFree && state.languageChangeCredits <= 0) {
        return errorResponse(
          route,
          403,
          "LANGUAGE_CHANGE_LOCKED",
          "Language change requires waiting 365 days or spending 1 unlock credit.",
        );
      }

      if (!dto.canChangeFree) {
        state.languageChangeCredits = Math.max(
          0,
          state.languageChangeCredits - 1,
        );
      }
      state.selectedLanguages = requested;
      state.lastLanguageChangeAt = nowIso;
      return okResponse(route, buildLanguagesDto());
    }

    if (apiPath === "/settings/languages/reorder" && method === "PUT") {
      const body = (parsedBody ?? {}) as { languages?: TargetLanguageCode[] };
      const requested = body.languages ?? [];
      const activeBefore = state.selectedLanguages.slice(
        0,
        activePlan.maxLanguages,
      );
      const activeAfter = requested.slice(0, activePlan.maxLanguages);
      const introducesNewActive = activeAfter.some(
        (lang) => !activeBefore.includes(lang),
      );

      if (introducesNewActive) {
        const dto = buildLanguagesDto();
        if (!dto.canChangeFree && state.languageChangeCredits <= 0) {
          return errorResponse(
            route,
            403,
            "LANGUAGE_CHANGE_LOCKED",
            "Promoting a locked language requires an unlock credit.",
          );
        }
        if (!dto.canChangeFree) {
          state.languageChangeCredits = Math.max(
            0,
            state.languageChangeCredits - 1,
          );
        }
        state.lastLanguageChangeAt = new Date().toISOString();
      }

      state.selectedLanguages = requested;
      return okResponse(route, buildLanguagesDto());
    }

    if (apiPath === "/settings/languages/unlock-change" && method === "POST") {
      if (state.accessRequestsEnabled) {
        return errorResponse(
          route,
          403,
          "ACCESS_REQUEST_REQUIRED",
          "Waitlist enabled: submit a language unlock request.",
        );
      }
      state.languageChangeCredits += 1;
      return okResponse(route, buildLanguagesDto());
    }

    if (apiPath === "/settings/categories" && method === "GET") {
      return okResponse(route, {
        catalog: [],
        selected: [...state.selectedCategories],
      });
    }

    if (apiPath === "/settings/categories/validate" && method === "POST") {
      const body = (parsedBody ?? {}) as { category?: string };
      const cleaned = (body.category ?? "").trim().replace(/\s+/g, " ");
      if (cleaned.length < 2 || cleaned.length > 50) {
        return errorResponse(
          route,
          400,
          "VALIDATION_ERROR",
          "Category must be between 2 and 50 characters.",
        );
      }
      if (BLOCKED_CATEGORY_PATTERNS.some((pattern) => pattern.test(cleaned))) {
        return errorResponse(
          route,
          400,
          "CATEGORY_MODERATION_REJECTED",
          "La categoría fue rechazada por moderación de contenido.",
        );
      }
      const normalized = cleaned.toLowerCase();
      if (!state.categoriesEvaluatedToday.includes(normalized)) {
        if (state.categoriesEvaluatedToday.length >= categoryDailyLimit) {
          return errorResponse(
            route,
            429,
            "CATEGORY_DAILY_LIMIT_REACHED",
            "Alcanzaste el límite diario de categorías personalizadas.",
          );
        }
        state.categoriesEvaluatedToday.push(normalized);
      }
      return okResponse(route, { category: cleaned });
    }

    if (apiPath === "/settings/categories" && method === "PUT") {
      const body = (parsedBody ?? {}) as { categories?: string[] };
      const requested = (body.categories ?? [])
        .map((c) => c.trim())
        .filter(Boolean);
      if (requested.length < 3) {
        return errorResponse(
          route,
          400,
          "VALIDATION_ERROR",
          "Minimum 3 categories required.",
        );
      }

      const existingKeys = new Set(
        state.selectedCategories.map((c) => c.trim().toLowerCase()),
      );
      for (const category of requested) {
        if (existingKeys.has(category.toLowerCase())) continue;
        if (
          BLOCKED_CATEGORY_PATTERNS.some((pattern) => pattern.test(category))
        ) {
          return errorResponse(
            route,
            400,
            "CATEGORY_MODERATION_REJECTED",
            "La categoría fue rechazada por moderación de contenido.",
          );
        }
        const normalized = category.toLowerCase();
        if (!state.categoriesEvaluatedToday.includes(normalized)) {
          if (state.categoriesEvaluatedToday.length >= categoryDailyLimit) {
            return errorResponse(
              route,
              429,
              "CATEGORY_DAILY_LIMIT_REACHED",
              "Alcanzaste el límite diario de categorías personalizadas.",
            );
          }
          state.categoriesEvaluatedToday.push(normalized);
        }
      }

      state.selectedCategories = requested;
      return okResponse(route, {
        catalog: [],
        selected: [...state.selectedCategories],
      });
    }

    if (apiPath === "/readings/options" && method === "GET") {
      return okResponse(route, {
        categories: [],
        difficulties: ["easy", "medium", "hard"],
        sizes: [
          {
            id: "short",
            label: "Corto",
            wordRange: "150–250 palabras",
            readingTime: "~2 min",
          },
          {
            id: "medium",
            label: "Medio",
            wordRange: "300–450 palabras",
            readingTime: "~4 min",
          },
          {
            id: "long",
            label: "Largo",
            wordRange: "500–750 palabras",
            readingTime: "~7 min",
          },
        ],
        cefrLevels: ["A1", "A2", "B1", "B2", "C1", "C2"],
      });
    }

    if (apiPath === "/readings" && method === "POST") {
      const body = (parsedBody ?? {}) as {
        language?: TargetLanguageCode;
        category?: string;
        difficulty?: "easy" | "medium" | "hard";
      };

      const langsDto = buildLanguagesDto();
      if (
        activePlan.id !== "dolly_pro" &&
        state.selectedLanguages.length === 0
      ) {
        return errorResponse(
          route,
          403,
          "LANGUAGE_NOT_SELECTED",
          "You must select at least one language first.",
        );
      }

      const targetLang = body.language ?? "en";
      if (!langsDto.active.includes(targetLang)) {
        return errorResponse(
          route,
          403,
          "SUBSCRIPTION_LANGUAGE_NOT_ALLOWED",
          "Selected language is not active on your current plan.",
        );
      }

      const pendingCount = state.readings.filter(
        (r) => !r.deletedAt && r.status === "pending",
      ).length;
      if (pendingCount >= 3) {
        return errorResponse(
          route,
          400,
          "READING_PENDING_LIMIT_REACHED",
          "Max 3 pending readings reached.",
        );
      }

      if (
        activePlan.dailyReadingsLimit !== null &&
        state.readingsCreatedToday >= activePlan.dailyReadingsLimit
      ) {
        return errorResponse(
          route,
          429,
          "READING_DAILY_LIMIT_REACHED",
          "Daily reading quota exhausted.",
        );
      }

      state.readingsCreatedToday += 1;
      const id = nextReadingId++;
      const created: MockReading = {
        id,
        userId: state.user.id,
        title: `Academic Study (${targetLang.toUpperCase()} #${id})`,
        description: `Reading about ${body.category ?? "technology"}`,
        content: `Exploration of ${body.category ?? "technology"} written for ${targetLang.toUpperCase()} learners at ${body.difficulty ?? "medium"} level. Comprehension requires synthesizing main principles clearly.`,
        category: body.category ?? "technology",
        difficulty: body.difficulty ?? "medium",
        language: targetLang,
        wordCount: 180,
        status: "pending",
        score: null,
        feedback: null,
        userResponse: null,
        passed: null,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      };
      state.readings.unshift(created);
      return okResponse(route, created, 201);
    }

    if (apiPath === "/readings" && method === "GET") {
      const statusFilter = reqUrl.searchParams.get("status");
      const activeReadings = state.readings.filter((r) => !r.deletedAt);
      const filtered = statusFilter
        ? activeReadings.filter((r) => r.status === statusFilter)
        : activeReadings;
      return okResponse(route, filtered);
    }

    if (apiPath === "/readings/pending" && method === "GET") {
      return okResponse(
        route,
        state.readings.filter((r) => !r.deletedAt && r.status === "pending"),
      );
    }

    if (apiPath === "/readings/completed" && method === "GET") {
      return okResponse(
        route,
        state.readings.filter((r) => !r.deletedAt && r.status === "completed"),
      );
    }

    const withReadingAvailability = (entry: MockGlossaryEntry) => {
      const source = state.readings.find((r) => r.id === entry.readingId);
      const readingAvailable = source
        ? source.deletedAt === null
        : (entry.readingAvailable ?? true);
      return { ...entry, readingAvailable };
    };

    if (apiPath === "/readings/glossary" && method === "GET") {
      return okResponse(route, state.explanations.map(withReadingAvailability));
    }

    const readingExplainMatch = /^\/readings\/(\d+)\/explanations$/.exec(
      apiPath,
    );
    if (readingExplainMatch) {
      const readingId = Number(readingExplainMatch[1]);
      if (method === "GET") {
        return okResponse(
          route,
          state.explanations
            .filter((e) => e.readingId === readingId)
            .map(withReadingAvailability),
        );
      }
      if (method === "POST") {
        const body = (parsedBody ?? {}) as { word?: string; context?: string };
        const reading =
          state.readings.find((r) => r.id === readingId) ?? state.readings[0];
        const word = body.word ?? "comprehension";
        const expId = nextExplanationId++;
        const entry: MockGlossaryEntry = {
          id: expId,
          readingId,
          readingTitle: reading?.title ?? `Reading #${readingId}`,
          readingAvailable: reading ? reading.deletedAt === null : true,
          word,
          normalizedWord: word.toLowerCase(),
          entryType: word.includes(" ") ? "phrase" : "word",
          language: reading?.language ?? "en",
          difficulty: reading?.difficulty ?? "medium",
          context: body.context ?? null,
          literalMeaning: `Significado de ${word}`,
          explanation: `Explicación contextual académica de "${word}".`,
          wordBreakdown: [],
          otherWaysToSay: [],
          otherContexts: [],
          isSaved: false,
          savedAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        state.explanations.unshift(entry);
        return okResponse(route, {
          ...entry,
          cached: false,
          reading,
        });
      }
    }

    const glossarySaveMatch =
      /^\/readings\/explanations\/(\d+)\/glossary$/.exec(apiPath);
    if (glossarySaveMatch && method === "PATCH") {
      const expId = Number(glossarySaveMatch[1]);
      const body = (parsedBody ?? {}) as { isSaved?: boolean };
      const target = state.explanations.find((e) => e.id === expId);
      if (!target) {
        return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
      }
      target.isSaved = Boolean(body.isSaved);
      target.savedAt = target.isSaved ? new Date().toISOString() : null;
      return okResponse(route, withReadingAvailability(target));
    }

    const readingEvalMatch = /^\/readings\/(\d+)\/evaluate$/.exec(apiPath);
    if (readingEvalMatch && method === "POST") {
      const readingId = Number(readingEvalMatch[1]);
      const body = (parsedBody ?? {}) as { userResponse?: string };
      const reading = state.readings.find((r) => r.id === readingId);
      if (!reading) {
        return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
      }
      reading.status = "completed";
      reading.score = 90;
      reading.passed = true;
      reading.feedback = "Excelente comprensión estructural del texto.";
      reading.userResponse = body.userResponse ?? "";
      reading.updatedAt = new Date().toISOString();
      for (const streak of state.friendStreaks) {
        if (
          streak._todayReadingId === reading.id ||
          (reading.originType === "friend_streak" &&
            streak.status === "active" &&
            !streak.myCompletedToday &&
            reading.friendStreakDayId === streak.id)
        ) {
          streak.myCompletedToday = true;
          if (streak.partnerCompletedToday) {
            streak.currentStreak += 1;
            streak.longestStreak = Math.max(
              streak.longestStreak,
              streak.currentStreak,
            );
          }
        }
      }
      return okResponse(route, {
        score: reading.score,
        passed: true,
        feedback: reading.feedback,
        userResponse: reading.userResponse,
        reading,
      });
    }

    const readingIdMatch = /^\/readings\/(\d+)$/.exec(apiPath);
    if (readingIdMatch) {
      const readingId = Number(readingIdMatch[1]);
      const reading = state.readings.find(
        (r) => r.id === readingId && !r.deletedAt,
      );
      if (!reading) {
        return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
      }
      if (method === "GET") {
        return okResponse(route, reading);
      }
      if (method === "DELETE") {
        reading.deletedAt = new Date().toISOString();
        return okResponse(route, null);
      }
    }

    if (apiPath === "/history/summary" && method === "GET") {
      const active = state.readings.filter((r) => !r.deletedAt);
      const completed = active.filter((r) => r.status === "completed");
      return okResponse(route, {
        readings: {
          total: active.length,
          pending: active.filter((r) => r.status === "pending").length,
          completed: completed.length,
          passed: completed.filter((r) => r.passed).length,
          averageScore: completed.length > 0 ? 90 : null,
        },
        recentScores: completed.map((r) => ({
          readingId: r.id,
          title: r.title,
          score: r.score,
          passed: r.passed,
          evaluatedAt: r.updatedAt,
        })),
        wordsLookedUp: state.explanations.length,
      });
    }

    if (apiPath === "/ia/chat" && method === "POST") {
      return okResponse(route, {
        text: "Respuesta académica simulada del tutor DolyNation.",
      });
    }

    if (apiPath.startsWith("/friends")) {
      if ((state.user.role ?? "student") === "admin") {
        return errorResponse(
          route,
          403,
          "RESOURCE_FORBIDDEN",
          "Friends module is only available for students.",
        );
      }

      const serializeStreak = (streak: MockFriendStreak) => ({
        id: streak.id,
        status: streak.status,
        myCategories: streak.myCategories,
        partnerCategories: streak.partnerCategories,
        language: streak.language,
        difficulty: streak.difficulty,
        size: streak.size,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastCompletedDate: streak.lastCompletedDate,
        myCompletedToday: streak.myCompletedToday,
        partnerCompletedToday: streak.partnerCompletedToday,
        friendUserId: streak.friendUserId,
      });

      if (apiPath === "/friends" && method === "GET") {
        const keys = Array.from(reqUrl.searchParams.keys());
        if (keys.length > 0) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            `Unexpected query parameter(s): ${keys.join(", ")}`,
          );
        }
        return okResponse(route, [...state.friends]);
      }

      if (apiPath === "/friends/requests/by-email" && method === "POST") {
        const body = (parsedBody ?? {}) as { email?: string };
        const extraKeys = Object.keys(body).filter((k) => k !== "email");
        if (extraKeys.length > 0) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            `property ${extraKeys[0]} should not exist`,
          );
        }
        const email = body.email?.trim() ?? "";
        if (!email || !email.includes("@")) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            "Valid email required.",
          );
        }
        if (email.toLowerCase() === state.user.email.toLowerCase()) {
          return errorResponse(
            route,
            400,
            "FRIENDSHIP_SELF_ACTION_NOT_ALLOWED",
            "Cannot friend yourself.",
          );
        }
        const requestId = ++nextFriendEntityId;
        const otherUserId = ++nextFriendEntityId + 50;
        const nowIso = new Date().toISOString();
        const created: MockFriendRequest = {
          requestId,
          id: otherUserId,
          fullName: email.split("@")[0] || "Estudiante",
          since: nowIso,
          direction: "outgoing",
          origin: "email",
          createdAt: nowIso,
        };
        state.outgoingFriendRequests.unshift(created);
        return okResponse(route, created, 201);
      }

      if (apiPath === "/friends/requests/incoming" && method === "GET") {
        return okResponse(route, [...state.incomingFriendRequests]);
      }

      if (apiPath === "/friends/requests/outgoing" && method === "GET") {
        return okResponse(route, [...state.outgoingFriendRequests]);
      }

      const acceptReqMatch = /^\/friends\/requests\/(\d+)\/accept$/.exec(
        apiPath,
      );
      if (acceptReqMatch && method === "POST") {
        const reqId = Number(acceptReqMatch[1]);
        const target = state.incomingFriendRequests.find(
          (r) => r.requestId === reqId,
        );
        if (!target) {
          return errorResponse(route, 404, "FRIENDSHIP_NOT_FOUND", "Not found");
        }
        state.incomingFriendRequests = state.incomingFriendRequests.filter(
          (r) => r.requestId !== reqId,
        );
        const nowIso = new Date().toISOString();
        let friendship = state.friends.find((f) => f.friend.id === target.id);
        if (!friendship) {
          friendship = {
            id: target.requestId,
            friend: {
              id: target.id,
              fullName: target.fullName,
              since: nowIso,
            },
            createdAt: nowIso,
          };
          state.friends.unshift(friendship);
        }
        return okResponse(route, friendship);
      }

      const rejectReqMatch = /^\/friends\/requests\/(\d+)\/reject$/.exec(
        apiPath,
      );
      if (rejectReqMatch && method === "POST") {
        const reqId = Number(rejectReqMatch[1]);
        const target = state.incomingFriendRequests.find(
          (r) => r.requestId === reqId,
        );
        if (!target) {
          return errorResponse(route, 404, "FRIENDSHIP_NOT_FOUND", "Not found");
        }
        state.incomingFriendRequests = state.incomingFriendRequests.filter(
          (r) => r.requestId !== reqId,
        );
        return okResponse(route, null);
      }

      const cancelReqMatch = /^\/friends\/requests\/(\d+)$/.exec(apiPath);
      if (cancelReqMatch && method === "DELETE") {
        const reqId = Number(cancelReqMatch[1]);
        const exists = state.outgoingFriendRequests.some(
          (r) => r.requestId === reqId,
        );
        if (!exists) {
          return errorResponse(route, 404, "FRIENDSHIP_NOT_FOUND", "Not found");
        }
        state.outgoingFriendRequests = state.outgoingFriendRequests.filter(
          (r) => r.requestId !== reqId,
        );
        return okResponse(route, null);
      }

      if (apiPath === "/friends/invite-links" && method === "GET") {
        return okResponse(
          route,
          state.friendInviteLinks
            .filter((link) => link.inviterUserId === state.user!.id)
            .map((link) => ({
              id: link.id,
              url: null,
              maxUses: link.maxUses,
              usesCount: link.usesCount,
              expiresAt: link.expiresAt,
              revokedAt: link.revokedAt,
            })),
        );
      }

      if (apiPath === "/friends/invite-links" && method === "POST") {
        const body = (parsedBody ?? {}) as Record<string, unknown>;
        const extraKeys = Object.keys(body).filter((k) => k !== "maxUses");
        if (extraKeys.length > 0) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            `property ${extraKeys[0]} should not exist`,
          );
        }
        const id = ++nextFriendEntityId;
        const token = `invite-${id}-token-0123456789abcdef012345`;
        const link: MockFriendInviteLink = {
          id,
          token,
          inviterUserId: state.user.id,
          inviterName: state.user.fullName ?? state.user.email,
          maxUses:
            body.maxUses === null
              ? null
              : typeof body.maxUses === "number"
                ? body.maxUses
                : 1,
          usesCount: 0,
          expiresAt: new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000,
          ).toISOString(),
          revokedAt: null,
        };
        state.friendInviteLinks.unshift(link);
        return okResponse(
          route,
          {
            id: link.id,
            url: `${urlObj.origin}/friends/invite?token=${encodeURIComponent(link.token)}`,
            maxUses: link.maxUses,
            usesCount: link.usesCount,
            expiresAt: link.expiresAt,
            revokedAt: link.revokedAt,
            token: link.token,
          },
          201,
        );
      }

      const revokeLinkMatch = /^\/friends\/invite-links\/(\d+)$/.exec(apiPath);
      if (revokeLinkMatch && method === "DELETE") {
        const linkId = Number(revokeLinkMatch[1]);
        const link = state.friendInviteLinks.find((l) => l.id === linkId);
        if (!link) {
          return errorResponse(route, 404, "FRIENDSHIP_NOT_FOUND", "Not found");
        }
        link.revokedAt = new Date().toISOString();
        return okResponse(route, null);
      }

      const acceptInviteMatch =
        /^\/friends\/invite-links\/([^/]+)\/accept$/.exec(apiPath);
      if (acceptInviteMatch && method === "POST") {
        const token = decodeURIComponent(acceptInviteMatch[1]);
        if (token.length < 32 || token.length > 256) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            "token must be longer than or equal to 32 characters",
          );
        }
        const link = state.friendInviteLinks.find((l) => l.token === token);
        if (
          !link ||
          link.revokedAt ||
          new Date(link.expiresAt).getTime() <= Date.now() ||
          (link.maxUses !== null && link.usesCount >= link.maxUses)
        ) {
          return errorResponse(
            route,
            400,
            "FRIENDSHIP_INVITE_LINK_INVALID",
            "Invalid invite link.",
          );
        }
        link.usesCount += 1;
        const nowIso = new Date().toISOString();
        const friendshipId = ++nextFriendEntityId;
        let friendship = state.friends.find(
          (f) => f.friend.id === link.inviterUserId,
        );
        if (!friendship) {
          friendship = {
            id: friendshipId,
            friend: {
              id: link.inviterUserId,
              fullName: link.inviterName,
              since: nowIso,
            },
            createdAt: nowIso,
          };
          state.friends.unshift(friendship);
        }
        return okResponse(route, friendship, 201);
      }

      const declineInviteMatch =
        /^\/friends\/invite-links\/([^/]+)\/decline$/.exec(apiPath);
      if (declineInviteMatch && method === "POST") {
        const token = decodeURIComponent(declineInviteMatch[1]);
        if (token.length < 32 || token.length > 256) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            "token must be longer than or equal to 32 characters",
          );
        }
        return okResponse(route, null);
      }

      if (apiPath === "/friends/blocks" && method === "GET") {
        return okResponse(route, [...state.blockedUsers]);
      }

      const blockUserMatch = /^\/friends\/blocks\/(\d+)$/.exec(apiPath);
      if (blockUserMatch) {
        const targetId = Number(blockUserMatch[1]);
        if (method === "POST") {
          const removedFriend = state.friends.find(
            (f) => f.friend.id === targetId,
          );
          state.friends = state.friends.filter((f) => f.friend.id !== targetId);
          state.friendStreaks = state.friendStreaks.filter(
            (s) => s.friendUserId !== targetId,
          );
          if (!state.blockedUsers.some((u) => u.id === targetId)) {
            state.blockedUsers.unshift({
              id: targetId,
              fullName: removedFriend?.friend.fullName ?? `Usuario ${targetId}`,
              createdAt: new Date().toISOString(),
            });
          }
          return okResponse(route, null);
        }
        if (method === "DELETE") {
          state.blockedUsers = state.blockedUsers.filter(
            (u) => u.id !== targetId,
          );
          return okResponse(route, null);
        }
      }

      if (apiPath === "/friends/streaks" && method === "GET") {
        return okResponse(
          route,
          state.friendStreaks
            .filter((s) => s.status !== "ended")
            .map(serializeStreak),
        );
      }

      const streakAcceptMatch = /^\/friends\/streaks\/(\d+)\/accept$/.exec(
        apiPath,
      );
      if (streakAcceptMatch && method === "POST") {
        if (
          parsedBody &&
          typeof parsedBody === "object" &&
          Object.keys(parsedBody as Record<string, unknown>).length > 0
        ) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            "accept endpoint does not accept a request body",
          );
        }
        const streakId = Number(streakAcceptMatch[1]);
        const streak = state.friendStreaks.find((s) => s.id === streakId);
        if (!streak || streak.status !== "pending_partner") {
          return errorResponse(
            route,
            400,
            "FRIEND_STREAK_INVALID_STATE",
            "Invalid state",
          );
        }
        streak.status = "active";
        const pool = Array.from(
          new Set([...streak.myCategories, ...streak.partnerCategories]),
        );
        const todayId = ++nextReadingId;
        streak._todayReadingId = todayId;
        const friend = state.friends.find(
          (f) => f.friend.id === streak.friendUserId,
        );
        state.readings.unshift({
          id: todayId,
          userId: state.user.id,
          title: `Shared Daily Reading (${friend?.friend.fullName ?? "Friend"})`,
          description: "Daily shared streak reading",
          content:
            "Daily streak content prepared for private reflection and evaluation.",
          category: pool[0] ?? streak.myCategories[0] ?? "General",
          difficulty: streak.difficulty,
          language: streak.language,
          wordCount: 240,
          status: "pending",
          originType: "friend_streak",
          friendStreakDayId: streak.id,
          score: null,
          feedback: null,
          userResponse: null,
          passed: null,
          createdAt: new Date().toISOString(),
          updatedAt: null,
          deletedAt: null,
        });
        return okResponse(route, serializeStreak(streak));
      }

      const streakRejectMatch = /^\/friends\/streaks\/(\d+)\/reject$/.exec(
        apiPath,
      );
      if (streakRejectMatch && method === "POST") {
        const streakId = Number(streakRejectMatch[1]);
        state.friendStreaks = state.friendStreaks.filter(
          (s) => s.id !== streakId,
        );
        return okResponse(route, null);
      }

      const streakCatsMatch = /^\/friends\/streaks\/(\d+)\/categories$/.exec(
        apiPath,
      );
      if (streakCatsMatch && method === "PATCH") {
        const streakId = Number(streakCatsMatch[1]);
        const body = (parsedBody ?? {}) as { categories?: string[] };
        const categories = (body.categories ?? []).filter(Boolean);
        const streak = state.friendStreaks.find((s) => s.id === streakId);
        if (!streak || categories.length !== 2) {
          return errorResponse(
            route,
            400,
            "FRIEND_STREAK_CATEGORIES_INVALID",
            "Invalid streak categories.",
          );
        }
        streak.myCategories = categories;
        return okResponse(route, serializeStreak(streak));
      }

      const streakIdMatch = /^\/friends\/streaks\/(\d+)$/.exec(apiPath);
      if (streakIdMatch) {
        const streakId = Number(streakIdMatch[1]);
        if (method === "GET") {
          const streak = state.friendStreaks.find((s) => s.id === streakId);
          return streak
            ? okResponse(route, serializeStreak(streak))
            : errorResponse(route, 404, "FRIENDSHIP_NOT_FOUND", "Not found");
        }
        if (method === "DELETE") {
          state.friendStreaks = state.friendStreaks.filter(
            (s) => s.id !== streakId,
          );
          return okResponse(route, null);
        }
      }

      const friendReadingsMatch = /^\/friends\/(\d+)\/readings$/.exec(apiPath);
      if (friendReadingsMatch && method === "GET") {
        const keys = Array.from(reqUrl.searchParams.keys());
        const disallowedKeys = keys.filter((k) => k !== "limit");
        if (disallowedKeys.length > 0) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            `property ${disallowedKeys[0]} should not exist`,
          );
        }
        const limitRaw = reqUrl.searchParams.get("limit");
        let limit = 20;
        if (limitRaw !== null) {
          limit = Number(limitRaw);
          if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
            return errorResponse(
              route,
              400,
              "VALIDATION_ERROR",
              "limit must be an integer between 1 and 50",
            );
          }
        }
        const friendId = Number(friendReadingsMatch[1]);
        const list = state.friendReadingsByUserId[friendId] ?? [];
        const safeItems = list.slice(0, limit).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          content: item.content,
          category: item.category,
          difficulty: item.difficulty,
          language: item.language,
          wordCount: item.wordCount,
          createdAt: item.createdAt,
        }));
        return okResponse(route, safeItems);
      }

      const friendReadingStartMatch =
        /^\/friends\/(\d+)\/readings\/(\d+)\/start$/.exec(apiPath);
      if (friendReadingStartMatch && method === "POST") {
        const friendId = Number(friendReadingStartMatch[1]);
        const sourceId = Number(friendReadingStartMatch[2]);
        const source = (state.friendReadingsByUserId[friendId] ?? []).find(
          (r) => r.id === sourceId,
        );
        if (!source) {
          return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
        }
        const existing = state.readings.find(
          (r) =>
            !r.deletedAt &&
            r.originType === "friend_copy" &&
            r.sourceReadingId === sourceId,
        );
        if (existing) {
          return okResponse(route, {
            readingId: existing.id,
            sourceReadingId: sourceId,
            originType: "friend_copy",
          });
        }
        const copyId = ++nextReadingId;
        const created: MockReading = {
          id: copyId,
          userId: state.user.id,
          title: source.title,
          description: source.description,
          content: source.content,
          category: source.category ?? "General",
          difficulty: source.difficulty ?? "medium",
          language: source.language,
          wordCount: source.wordCount ?? 200,
          status: "pending",
          originType: "friend_copy",
          sourceReadingId: sourceId,
          score: null,
          feedback: null,
          userResponse: null,
          passed: null,
          createdAt: new Date().toISOString(),
          updatedAt: null,
          deletedAt: null,
        };
        state.readings.unshift(created);
        return okResponse(route, {
          readingId: copyId,
          sourceReadingId: sourceId,
          originType: "friend_copy",
        });
      }

      const friendReadingDetailMatch =
        /^\/friends\/(\d+)\/readings\/(\d+)$/.exec(apiPath);
      if (friendReadingDetailMatch && method === "GET") {
        const friendId = Number(friendReadingDetailMatch[1]);
        const readingId = Number(friendReadingDetailMatch[2]);
        const source = (state.friendReadingsByUserId[friendId] ?? []).find(
          (r) => r.id === readingId,
        );
        if (!source) {
          return errorResponse(route, 404, "RESOURCE_NOT_FOUND", "Not found");
        }
        return okResponse(route, {
          id: source.id,
          title: source.title,
          description: source.description,
          content: source.content,
          category: source.category,
          difficulty: source.difficulty,
          language: source.language,
          wordCount: source.wordCount,
          createdAt: source.createdAt,
        });
      }

      const friendCatsCopyMatch =
        /^\/friends\/(\d+)\/categories\/copy$/.exec(apiPath);
      if (friendCatsCopyMatch && method === "POST") {
        const friendId = Number(friendCatsCopyMatch[1]);
        const approvedSet = new Set(
          (state.friendCategoriesByUserId[friendId] ?? []).map((c) =>
            c.trim().toLowerCase(),
          ),
        );
        const body = (parsedBody ?? {}) as { categories?: string[] };
        const incoming = (body.categories ?? []).filter(Boolean);
        if (
          incoming.length === 0 ||
          incoming.some((c) => !approvedSet.has(c.trim().toLowerCase()))
        ) {
          return errorResponse(
            route,
            400,
            "FRIEND_STREAK_CATEGORIES_INVALID",
            "Only approved categories from this friend can be copied.",
          );
        }
        const maxCats = activePlan.maxCategories ?? 999;
        const available = Math.max(
          0,
          maxCats - state.selectedCategories.length,
        );
        const activated: string[] = [];
        const savedOnly: string[] = [];

        for (const cat of incoming) {
          const alreadySelected = state.selectedCategories.some(
            (c) => c.toLowerCase() === cat.toLowerCase(),
          );
          if (alreadySelected || activated.length < available) {
            activated.push(cat);
            if (!alreadySelected) {
              state.selectedCategories.push(cat);
            }
          } else {
            savedOnly.push(cat);
          }
        }

        return okResponse(route, {
          activated,
          savedOnly,
        });
      }

      const friendCatsMatch = /^\/friends\/(\d+)\/categories$/.exec(apiPath);
      if (friendCatsMatch && method === "GET") {
        const friendId = Number(friendCatsMatch[1]);
        const rawCats = state.friendCategoriesByUserId[friendId] ?? [];
        return okResponse(
          route,
          rawCats.map((category) => ({
            category,
            canonicalKey: category.trim().toLowerCase(),
          })),
        );
      }

      const proposeStreakMatch = /^\/friends\/(\d+)\/streak$/.exec(apiPath);
      if (proposeStreakMatch && method === "POST") {
        const friendId = Number(proposeStreakMatch[1]);
        const body = (parsedBody ?? {}) as Record<string, unknown>;
        const allowedKeys = new Set([
          "categories",
          "friendCategories",
          "language",
          "difficulty",
          "size",
        ]);
        const extraKeys = Object.keys(body).filter((k) => !allowedKeys.has(k));
        if (extraKeys.length > 0) {
          return errorResponse(
            route,
            400,
            "VALIDATION_ERROR",
            `property ${extraKeys[0]} should not exist`,
          );
        }
        const categories = Array.isArray(body.categories)
          ? body.categories.filter(
              (item): item is string => typeof item === "string" && Boolean(item.trim()),
            )
          : [];
        const friendCategories = Array.isArray(body.friendCategories)
          ? body.friendCategories.filter(
              (item): item is string => typeof item === "string" && Boolean(item.trim()),
            )
          : [];
        if (
          categories.length !== 2 ||
          friendCategories.length !== 2 ||
          typeof body.language !== "string"
        ) {
          return errorResponse(
            route,
            400,
            "FRIEND_STREAK_CATEGORIES_INVALID",
            "Select 2 own categories and 2 friend categories.",
          );
        }
        const created: MockFriendStreak = {
          id: ++nextFriendEntityId,
          status: "pending_partner",
          myCategories: categories,
          partnerCategories: friendCategories,
          language: body.language as TargetLanguageCode,
          difficulty:
            (body.difficulty as "easy" | "medium" | "hard" | undefined) ??
            "medium",
          size:
            (body.size as "short" | "medium" | "long" | undefined) ?? "medium",
          currentStreak: 0,
          longestStreak: 0,
          lastCompletedDate: null,
          myCompletedToday: false,
          partnerCompletedToday: false,
          friendUserId: friendId,
        };
        state.friendStreaks.unshift(created);
        return okResponse(route, serializeStreak(created), 201);
      }

      const friendRemoveMatch = /^\/friends\/(\d+)$/.exec(apiPath);
      if (friendRemoveMatch && method === "DELETE") {
        const friendId = Number(friendRemoveMatch[1]);
        state.friends = state.friends.filter((f) => f.friend.id !== friendId);
        state.friendStreaks = state.friendStreaks.filter(
          (s) => s.friendUserId !== friendId,
        );
        return okResponse(route, null);
      }
    }

    return errorResponse(
      route,
      404,
      "RESOURCE_NOT_FOUND",
      `Unmocked route: ${method} ${apiPath}`,
    );
  });

  return { state, setSessionCookie };
}

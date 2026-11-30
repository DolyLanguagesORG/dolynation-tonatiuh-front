import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { ReactNode } from "react";

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockLogin = jest.fn();
const mockVerifyMfaLogin = jest.fn();
const mockClearPendingMfaChallenge = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => "/login",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/context", () => ({
  sanitizeRedirectPath: (_path: string, fallback: string) => fallback,
  useAuth: () => ({
    login: mockLogin,
    verifyMfaLogin: mockVerifyMfaLogin,
    clearPendingMfaChallenge: mockClearPendingMfaChallenge,
    pendingMfaChallenge: null,
    logout: jest.fn(),
    isAuthenticated: false,
    user: null,
  }),
}));

import { LoginView } from "@/app/login/_components/login-view";
import { LocaleProvider } from "@/i18n";
import { ApiClientError, ErrorCode, resolveErrorMessage } from "@/lib/api-errors";

function Wrapper({ children }: { children: ReactNode }) {
  return <LocaleProvider initialLocale="es">{children}</LocaleProvider>;
}

describe("LoginView language switcher", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    document.documentElement.lang = "es";
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("cambia el idioma de la interfaz desde el login con el mismo selector del dashboard", async () => {
    const user = userEvent.setup();
    render(<LoginView />, { wrapper: Wrapper });

    expect(screen.getByText("Reanudar DolySesion")).toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: /Idioma de interfaz/i });
    expect(trigger).toBeInTheDocument();
    expect(screen.getByText("ES")).toBeInTheDocument();

    await user.click(trigger);

    const options = screen.getAllByRole("menuitemradio");
    expect(options).toHaveLength(4);

    await user.click(screen.getByRole("menuitemradio", { name: /English/i }));

    // La interfaz completa pasa a ingles.
    expect(screen.getByText("Resume DolySession")).toBeInTheDocument();
    expect(screen.getByText("EN")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Interface language/i }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("muestra solo un mensaje amigable sin códigos técnicos al fallar el inicio de sesión", async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(
      new ApiClientError({
        code: ErrorCode.AUTH_INVALID_CREDENTIALS,
        message: "Invalid email or password",
        status: 401,
      }),
    );

    render(<LoginView />, { wrapper: Wrapper });

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      "usuario@ejemplo.com",
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), "WrongPass123!");
    await user.click(
      screen.getByRole("button", { name: "Iniciar sesión en DolyNation" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      resolveErrorMessage(ErrorCode.AUTH_INVALID_CREDENTIALS, "es"),
    );
    expect(alert).not.toHaveTextContent("AUTH_INVALID_CREDENTIALS");
    expect(
      screen.queryByText("AUTH_INVALID_CREDENTIALS"),
    ).not.toBeInTheDocument();
  });

  it("pide segundo factor cuando login retorna mfaRequired y completa acceso con verifyMfaLogin", async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce({
      id: 101,
      email: "mfa@ejemplo.com",
      fullName: "Ada MFA",
      role: "student",
      subscriptionTier: "dolly_pro",
      currentStreak: 0,
      lastStreakDate: null,
      emailVerifiedAt: "2026-11-10T00:00:00.000Z",
      mfaEnabled: true,
      createdAt: "2026-11-01T00:00:00.000Z",
      mfaRequired: true,
      mfaChallengeToken: "challenge-jwt-1",
    });

    mockVerifyMfaLogin
      .mockRejectedValueOnce(
        new ApiClientError({
          code: ErrorCode.AUTH_MFA_INVALID_CODE,
          message: "Invalid MFA code",
          status: 401,
        }),
      )
      .mockResolvedValueOnce({
        id: 101,
        email: "mfa@ejemplo.com",
        fullName: "Ada MFA",
        role: "student",
        subscriptionTier: "dolly_pro",
        currentStreak: 0,
        lastStreakDate: null,
        emailVerifiedAt: "2026-11-10T00:00:00.000Z",
        mfaEnabled: true,
        createdAt: "2026-11-01T00:00:00.000Z",
      });

    render(<LoginView />, { wrapper: Wrapper });

    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      "mfa@ejemplo.com",
    );
    await user.type(screen.getByLabelText(/^Contraseña/i), "StrongPass123!");
    await user.click(
      screen.getByRole("button", { name: "Iniciar sesión en DolyNation" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Verificación en dos pasos" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/mfa@ejemplo\.com/)).toBeInTheDocument();

    const codeInput = screen.getByLabelText(/Código de verificación/i);
    await user.type(codeInput, "000000");
    await user.click(
      screen.getByRole("button", { name: "Verificar y continuar" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      resolveErrorMessage(ErrorCode.AUTH_MFA_INVALID_CODE, "es"),
    );
    expect(alert).not.toHaveTextContent("AUTH_MFA_INVALID_CODE");

    await user.clear(codeInput);
    await user.type(codeInput, "123456");
    await user.click(
      screen.getByRole("button", { name: "Verificar y continuar" }),
    );

    expect(mockVerifyMfaLogin).toHaveBeenLastCalledWith({
      challengeToken: "challenge-jwt-1",
      code: "123456",
    });
    expect(mockReplace).toHaveBeenCalledWith("/");
  });
});

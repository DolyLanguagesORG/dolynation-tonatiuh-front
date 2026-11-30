import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
  usePathname: () => "/forgot-password",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("@/components/security", () => ({
  TurnstileField: () => <div data-testid="turnstile-stub" />,
  useTurnstile: () => ({
    containerRef: { current: null },
    execute: async () => "mock-turnstile-token",
    reset: jest.fn(),
  }),
}));

import { ForgotPasswordView } from "@/app/forgot-password/_components/forgot-password-view";
import { LocaleProvider } from "@/i18n";
import { ApiClientError, authService, ErrorCode } from "@/lib";

function Wrapper({ children }: { children: ReactNode }) {
  return <LocaleProvider initialLocale="es">{children}</LocaleProvider>;
}

describe("ForgotPasswordView multi-channel recovery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("mantiene correo electrónico por defecto y permite recuperar por pregunta secreta, SMS y llamada", async () => {
    const user = userEvent.setup();
    jest
      .spyOn(authService, "getRecoveryOptions")
      .mockResolvedValue({
        message: "OK",
        data: {
          email: true,
          securityQuestion: true,
          securityQuestionKey: "first_pet",
          sms: true,
          voice: true,
          maskedPhone: "+52******5678",
          phoneChannelsAvailable: true,
        },
        error: null,
      });
    const verifyQuestionSpy = jest
      .spyOn(authService, "verifyRecoverySecurityQuestion")
      .mockResolvedValue({
        message: "OK",
        data: { resetToken: "reset-from-question", expiresInMinutes: 15 },
        error: null,
      });
    const requestPhoneSpy = jest
      .spyOn(authService, "requestPhoneRecoveryCode")
      .mockResolvedValue({
        message: "OK",
        data: {
          sent: true,
          channel: "voice",
          maskedPhone: "+52******5678",
          expiresInMinutes: 10,
          devCode: "246810",
        },
        error: null,
      });
    const verifyPhoneSpy = jest
      .spyOn(authService, "verifyPhoneRecoveryCode")
      .mockResolvedValue({
        message: "OK",
        data: { resetToken: "reset-from-voice", expiresInMinutes: 15 },
        error: null,
      });

    render(<ForgotPasswordView />, { wrapper: Wrapper });

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    expect(emailInput).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar enlace de recuperación" }),
    ).toBeInTheDocument();

    await user.type(emailInput, "ada@example.com");

    await user.click(screen.getByRole("radio", { name: "Pregunta secreta" }));

    await waitFor(() =>
      expect(
        screen.getByText("¿Cómo se llamaba tu primera mascota?"),
      ).toBeInTheDocument(),
    );

    await user.type(
      screen.getByLabelText(/Tu respuesta secreta/i),
      "Firulais",
    );
    await user.click(
      screen.getByRole("button", { name: "Verificar respuesta y continuar" }),
    );

    await waitFor(() =>
      expect(verifyQuestionSpy).toHaveBeenCalledWith(
        { email: "ada@example.com", answer: "Firulais" },
        { captchaToken: "mock-turnstile-token" },
      ),
    );
    expect(mockPush).toHaveBeenCalledWith(
      "/reset-password?token=reset-from-question",
    );

    await user.click(screen.getByRole("radio", { name: "Llamada" }));
    await user.click(
      screen.getByRole("button", { name: "Enviar código de 6 dígitos" }),
    );

    await waitFor(() =>
      expect(requestPhoneSpy).toHaveBeenCalledWith(
        { email: "ada@example.com", channel: "voice" },
        { captchaToken: "mock-turnstile-token" },
      ),
    );
    expect(screen.getByText(/246810/)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Código de verificación \(6 dígitos\)/i),
      "246810",
    );
    await user.click(
      screen.getByRole("button", { name: "Validar código y continuar" }),
    );

    await waitFor(() =>
      expect(verifyPhoneSpy).toHaveBeenCalledWith(
        { email: "ada@example.com", channel: "voice", code: "246810" },
        { captchaToken: "mock-turnstile-token" },
      ),
    );
    expect(mockPush).toHaveBeenCalledWith(
      "/reset-password?token=reset-from-voice",
    );
  });

  it("muestra mensaje amigable sin exponer códigos técnicos cuando falla la respuesta secreta", async () => {
    const user = userEvent.setup();
    jest
      .spyOn(authService, "getRecoveryOptions")
      .mockResolvedValue({
        message: "OK",
        data: {
          email: true,
          securityQuestion: true,
          securityQuestionKey: "first_pet",
          sms: false,
          voice: false,
          maskedPhone: null,
          phoneChannelsAvailable: true,
        },
        error: null,
      });
    jest
      .spyOn(authService, "verifyRecoverySecurityQuestion")
      .mockRejectedValue(
        new ApiClientError({
          code: ErrorCode.AUTH_RECOVERY_INVALID_ANSWER,
          status: 401,
          message: "Wrong security answer",
        }),
      );

    render(<ForgotPasswordView />, { wrapper: Wrapper });

    await user.type(screen.getByLabelText(/Correo electrónico/i), "a@b.com");
    await user.click(screen.getByRole("radio", { name: "Pregunta secreta" }));

    await waitFor(() =>
      expect(
        screen.getByLabelText(/Tu respuesta secreta/i),
      ).toBeInTheDocument(),
    );
    await user.type(
      screen.getByLabelText(/Tu respuesta secreta/i),
      "Equivocada",
    );
    await user.click(
      screen.getByRole("button", { name: "Verificar respuesta y continuar" }),
    );

    await waitFor(() =>
      expect(
        screen.getByText(/La respuesta de seguridad no coincide/i),
      ).toBeInTheDocument(),
    );
    expect(
      screen.queryByText("AUTH_RECOVERY_INVALID_ANSWER"),
    ).not.toBeInTheDocument();
  });
});

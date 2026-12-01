import { describe, expect, it, jest } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import {
  type PendingPhoneVerificationState,
  SecurityRecoveryCard,
} from "@/app/profile/_components/security-recovery-card";
import { getDictionary } from "@/i18n";
import type {
  RecoveryStatusResponse,
  RemoveRecoveryMethodInput,
  SetSecurityQuestionInput,
  StartRecoveryPhoneInput,
} from "@/lib";

const t = getDictionary("es");

const INITIAL_STATUS: RecoveryStatusResponse = {
  hasLocalPassword: true,
  emailRecoveryAvailable: true,
  securityQuestionConfigured: false,
  securityQuestionKey: null,
  securityQuestionUpdatedAt: null,
  phoneConfigured: false,
  maskedPhone: null,
  phoneVerifiedAt: null,
  phoneChannelsAvailable: true,
  phoneProviderMode: "mock",
};

describe("SecurityRecoveryCard", () => {
  it("permite configurar y quitar pregunta secreta y verificar/desvincular teléfono para SMS y llamada", async () => {
    const user = userEvent.setup();
    const saveQuestionSpy = jest.fn<
      (input: SetSecurityQuestionInput) => Promise<boolean>
    >(async () => true);
    const removeQuestionSpy = jest.fn<
      (input: RemoveRecoveryMethodInput) => Promise<boolean>
    >(async () => true);
    const startPhoneSpy = jest.fn<
      (input: StartRecoveryPhoneInput) => Promise<boolean>
    >(async () => true);
    const confirmPhoneSpy = jest.fn<(code: string) => Promise<boolean>>(
      async () => true,
    );
    const removePhoneSpy = jest.fn<
      (input: RemoveRecoveryMethodInput) => Promise<boolean>
    >(async () => true);

    function Harness() {
      const [status, setStatus] =
        useState<RecoveryStatusResponse>(INITIAL_STATUS);
      const [pendingPhone, setPendingPhone] =
        useState<PendingPhoneVerificationState | null>(null);

      return (
        <SecurityRecoveryCard
          t={t}
          locale="es"
          recoveryStatus={status}
          pendingPhoneVerification={pendingPhone}
          isManagingRecovery={false}
          onSaveSecurityQuestion={async (input) => {
            await saveQuestionSpy(input);
            setStatus((prev) => ({
              ...prev,
              securityQuestionConfigured: true,
              securityQuestionKey: input.questionKey,
              securityQuestionUpdatedAt: "2026-11-30T10:00:00.000Z",
            }));
            return true;
          }}
          onRemoveSecurityQuestion={async (input) => {
            await removeQuestionSpy(input);
            setStatus((prev) => ({
              ...prev,
              securityQuestionConfigured: false,
              securityQuestionKey: null,
              securityQuestionUpdatedAt: null,
            }));
            return true;
          }}
          onStartPhoneVerification={async (input) => {
            await startPhoneSpy(input);
            setPendingPhone({
              channel: input.channel,
              phoneE164: input.phoneE164,
              maskedPhone: "+52******5678",
              expiresInMinutes: 10,
              devCode: "654321",
            });
            return true;
          }}
          onConfirmPhoneVerification={async (code) => {
            await confirmPhoneSpy(code);
            setPendingPhone(null);
            setStatus((prev) => ({
              ...prev,
              phoneConfigured: true,
              maskedPhone: "+52******5678",
              phoneVerifiedAt: "2026-11-30T10:05:00.000Z",
            }));
            return true;
          }}
          onCancelPhoneVerification={() => setPendingPhone(null)}
          onRemoveRecoveryPhone={async (input) => {
            await removePhoneSpy(input);
            setStatus((prev) => ({
              ...prev,
              phoneConfigured: false,
              maskedPhone: null,
              phoneVerifiedAt: null,
            }));
            return true;
          }}
        />
      );
    }

    render(<Harness />);

    expect(screen.getByText("SOLO CORREO")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Selecciona una pregunta"),
      "first_pet",
    );
    await user.type(screen.getByLabelText("Respuesta secreta"), "Firulais");
    await user.type(
      document.getElementById("recovery-question-password") as HTMLElement,
      "Secret123!",
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar pregunta secreta" }),
    );

    await waitFor(() =>
      expect(saveQuestionSpy).toHaveBeenCalledWith({
        questionKey: "first_pet",
        answer: "Firulais",
        currentPassword: "Secret123!",
      }),
    );

    await user.type(
      screen.getByLabelText(/Número en formato internacional E\.164/i),
      "+525512345678",
    );
    await user.click(
      screen.getByRole("radio", { name: "Llamada telefónica" }),
    );
    await user.type(
      document.getElementById("recovery-phone-password") as HTMLElement,
      "Secret123!",
    );
    await user.click(
      screen.getByRole("button", { name: "Enviar código de verificación" }),
    );

    await waitFor(() =>
      expect(startPhoneSpy).toHaveBeenCalledWith({
        phoneE164: "+525512345678",
        channel: "voice",
        currentPassword: "Secret123!",
      }),
    );

    expect(screen.getByText(/654321/)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Código recibido \(6 dígitos\)/i),
      "654321",
    );
    await user.click(
      screen.getByRole("button", { name: "Confirmar teléfono" }),
    );

    await waitFor(() =>
      expect(confirmPhoneSpy).toHaveBeenCalledWith("654321"),
    );
    expect(screen.getByText("MULTI-CANAL ACTIVO")).toBeInTheDocument();

    await user.type(
      document.getElementById("recovery-question-password") as HTMLElement,
      "Secret123!",
    );
    await user.click(
      screen.getByRole("button", { name: "Eliminar pregunta" }),
    );

    await waitFor(() =>
      expect(removeQuestionSpy).toHaveBeenCalledWith({
        currentPassword: "Secret123!",
      }),
    );
    expect(screen.getByText("SOLO CORREO")).toBeInTheDocument();
  });

  it("no se renderiza cuando la cuenta es solo-OAuth sin contraseña local o sin estado confirmado", () => {
    const { container, rerender } = render(
      <SecurityRecoveryCard
        t={t}
        locale="es"
        recoveryStatus={{
          ...INITIAL_STATUS,
          hasLocalPassword: false,
          emailRecoveryAvailable: false,
        }}
        pendingPhoneVerification={null}
        isManagingRecovery={false}
        onSaveSecurityQuestion={async () => false}
        onRemoveSecurityQuestion={async () => false}
        onStartPhoneVerification={async () => false}
        onConfirmPhoneVerification={async () => false}
        onCancelPhoneVerification={() => {}}
        onRemoveRecoveryPhone={async () => false}
      />,
    );

    expect(container.firstChild).toBeNull();

    rerender(
      <SecurityRecoveryCard
        t={t}
        locale="es"
        recoveryStatus={null}
        pendingPhoneVerification={null}
        isManagingRecovery={false}
        onSaveSecurityQuestion={async () => false}
        onRemoveSecurityQuestion={async () => false}
        onStartPhoneVerification={async () => false}
        onConfirmPhoneVerification={async () => false}
        onCancelPhoneVerification={() => {}}
        onRemoveRecoveryPhone={async () => false}
      />,
    );

    expect(container.firstChild).toBeNull();
  });
});

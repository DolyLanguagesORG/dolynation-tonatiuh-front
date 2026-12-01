import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { SecurityMfaCard } from "@/app/profile/_components/security-mfa-card";
import { getDictionary } from "@/i18n";
import type { MfaDisableInput, MfaSetupResponse, MfaStatusResponse } from "@/lib";

const t = getDictionary("es");

const SETUP_FIXTURE: MfaSetupResponse = {
  secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
  otpauthUrl:
    "otpauth://totp/DolyNation:student%40example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=DolyNation",
  issuer: "DolyNation",
  accountName: "student@example.com",
};

const BACKUP_CODES = [
  "ABCD-1234",
  "EFGH-5678",
  "JKLM-9012",
  "NPQR-3456",
  "STUV-7890",
  "WXYZ-2345",
  "BCDE-6789",
  "FGHI-0123",
];

describe("SecurityMfaCard", () => {
  it("supports setup with QR, confirmation showing 8 backup codes, regeneration, and disable", async () => {
    const user = userEvent.setup();
    const onStartSetupSpy = jest.fn(async () => true);
    const onConfirmSetupSpy = jest.fn<(code: string) => Promise<boolean>>(
      async () => true,
    );
    const onRegenerateSpy = jest.fn<(code: string) => Promise<boolean>>(
      async () => true,
    );
    const onDisableSpy = jest.fn<(input: MfaDisableInput) => Promise<boolean>>(
      async () => true,
    );

    function Harness() {
      const [status, setStatus] = useState<MfaStatusResponse>({
        enabled: false,
        enabledAt: null,
        backupCodesRemaining: 0,
      });
      const [setup, setSetup] = useState<MfaSetupResponse | null>(null);
      const [codes, setCodes] = useState<string[] | null>(null);

      return (
        <SecurityMfaCard
          t={t}
          locale="es"
          mfaStatus={status}
          mfaSetup={setup}
          revealedBackupCodes={codes}
          isManagingMfa={false}
          onStartSetup={async () => {
            await onStartSetupSpy();
            setSetup(SETUP_FIXTURE);
            return true;
          }}
          onCancelSetup={() => setSetup(null)}
          onConfirmSetup={async (code) => {
            await onConfirmSetupSpy(code);
            setSetup(null);
            setStatus({
              enabled: true,
              enabledAt: "2026-11-30T10:00:00.000Z",
              backupCodesRemaining: BACKUP_CODES.length,
            });
            setCodes(BACKUP_CODES);
            return true;
          }}
          onRegenerateBackupCodes={async (code) => {
            await onRegenerateSpy(code);
            setCodes([
              "RGEN-1111",
              "RGEN-2222",
              "RGEN-3333",
              "RGEN-4444",
              "RGEN-5555",
              "RGEN-6666",
              "RGEN-7777",
              "RGEN-8888",
            ]);
            return true;
          }}
          onDisableMfa={async (input) => {
            await onDisableSpy(input);
            setStatus({
              enabled: false,
              enabledAt: null,
              backupCodesRemaining: 0,
            });
            setCodes(null);
            return true;
          }}
          onDismissBackupCodes={() => setCodes(null)}
        />
      );
    }

    render(<Harness />);

    expect(screen.getByText("DESACTIVADA")).toBeInTheDocument();

    // Start MFA setup -> renders QR SVG and manual Base32 secret
    await user.click(screen.getByRole("button", { name: "Configurar MFA" }));
    expect(onStartSetupSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("img", { name: t.profile.security.mfa.qrAriaLabel }),
    ).toBeInTheDocument();
    expect(screen.getByText(SETUP_FIXTURE.secret)).toBeInTheDocument();

    // Submitting empty shows validation error first
    await user.click(
      screen.getByRole("button", { name: "Confirmar y activar" }),
    );
    expect(
      screen.getByText(t.profile.security.mfa.confirmCodeRequired),
    ).toBeInTheDocument();

    // Confirm with valid 6-digit code
    await user.type(screen.getByLabelText(/Código de confirmación/i), "123456");
    await user.click(
      screen.getByRole("button", { name: "Confirmar y activar" }),
    );

    await waitFor(() => {
      expect(onConfirmSetupSpy).toHaveBeenCalledWith("123456");
    });
    expect(screen.getByText("ACTIVA")).toBeInTheDocument();
    const list = screen.getByTestId("mfa-backup-codes-list");
    expect(list.querySelectorAll("code")).toHaveLength(8);
    expect(screen.getByText("ABCD-1234")).toBeInTheDocument();

    // Dismiss one-time notice then regenerate backup codes
    await user.click(screen.getByRole("button", { name: "Ya los guardé" }));
    expect(screen.queryByTestId("mfa-backup-codes-list")).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Regenerar códigos de respaldo" }),
    );
    await user.type(screen.getByLabelText(/Código TOTP actual/i), "654321");
    await user.click(
      screen.getByRole("button", { name: "Generar 8 códigos nuevos" }),
    );

    await waitFor(() => {
      expect(onRegenerateSpy).toHaveBeenCalledWith("654321");
    });
    expect(screen.getByText("RGEN-1111")).toBeInTheDocument();

    // Disable MFA
    await user.click(screen.getByRole("button", { name: "Desactivar MFA" }));
    await user.type(screen.getByLabelText(/Contraseña actual/i), "Secret123!");
    await user.type(
      screen.getByLabelText(/Código TOTP o de respaldo/i),
      "123456",
    );
    await user.click(
      screen.getByRole("button", { name: "Confirmar desactivación" }),
    );

    await waitFor(() => {
      expect(onDisableSpy).toHaveBeenCalledWith({
        code: "123456",
        password: "Secret123!",
      });
    });
    expect(screen.getByText("DESACTIVADA")).toBeInTheDocument();
  });

  it("hides current password field when disabling MFA for OAuth-only accounts", async () => {
    const user = userEvent.setup();
    const onDisableSpy = jest.fn<(input: MfaDisableInput) => Promise<boolean>>(
      async () => true,
    );

    render(
      <SecurityMfaCard
        t={t}
        locale="es"
        hasLocalPassword={false}
        mfaStatus={{
          enabled: true,
          enabledAt: "2026-11-30T10:00:00.000Z",
          backupCodesRemaining: 8,
        }}
        mfaSetup={null}
        revealedBackupCodes={null}
        isManagingMfa={false}
        onStartSetup={async () => false}
        onCancelSetup={() => {}}
        onConfirmSetup={async () => false}
        onRegenerateBackupCodes={async () => false}
        onDisableMfa={onDisableSpy}
        onDismissBackupCodes={() => {}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Desactivar MFA" }));
    expect(screen.getByText(t.profile.security.mfa.disableDescOAuth)).toBeInTheDocument();
    expect(document.getElementById("mfa-disable-password")).toBeNull();

    await user.type(
      screen.getByLabelText(/Código TOTP o de respaldo/i),
      "123456",
    );
    await user.click(
      screen.getByRole("button", { name: "Confirmar desactivación" }),
    );

    await waitFor(() => {
      expect(onDisableSpy).toHaveBeenCalledWith({ code: "123456" });
    });
  });
});

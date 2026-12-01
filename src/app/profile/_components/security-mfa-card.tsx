"use client";

import { type FormEvent, useState } from "react";

import { TotpQrCode } from "@/components/auth";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Heading,
  Icon,
  Input,
  PasswordInput,
  Text,
} from "@/components/ui";
import { formatMessage, type Dictionary, type Locale } from "@/i18n";
import {
  getDateLocale,
  type MfaDisableInput,
  type MfaSetupResponse,
  type MfaStatusResponse,
} from "@/lib";

export interface SecurityMfaCardProps {
  t: Dictionary;
  locale: Locale;
  hasLocalPassword?: boolean;
  mfaStatus: MfaStatusResponse | null;
  mfaSetup: MfaSetupResponse | null;
  revealedBackupCodes: string[] | null;
  isManagingMfa: boolean;
  onStartSetup: () => Promise<boolean>;
  onCancelSetup: () => void;
  onConfirmSetup: (code: string) => Promise<boolean>;
  onRegenerateBackupCodes: (code: string) => Promise<boolean>;
  onDisableMfa: (input: MfaDisableInput) => Promise<boolean>;
  onDismissBackupCodes: () => void;
  onNotifyCopied?: (message: string) => void;
}

/**
 * Tarjeta de configuración de autenticación multifactor (TOTP + códigos de respaldo)
 * en la vista de Perfil (`/profile`).
 */
export function SecurityMfaCard({
  t,
  locale,
  hasLocalPassword = true,
  mfaStatus,
  mfaSetup,
  revealedBackupCodes,
  isManagingMfa,
  onStartSetup,
  onCancelSetup,
  onConfirmSetup,
  onRegenerateBackupCodes,
  onDisableMfa,
  onDismissBackupCodes,
  onNotifyCopied,
}: SecurityMfaCardProps) {
  const tm = t.profile.security.mfa;
  const isEnabled = Boolean(mfaStatus?.enabled);

  const [confirmCode, setConfirmCode] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [activeActionPanel, setActiveActionPanel] = useState<
    "regenerate" | "disable" | null
  >(null);
  const [regenerateCode, setRegenerateCode] = useState("");
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [disableError, setDisableError] = useState<string | null>(null);

  const enabledSinceLabel =
    isEnabled && mfaStatus?.enabledAt
      ? formatMessage(tm.enabledSince, {
          date: new Date(mfaStatus.enabledAt).toLocaleDateString(
            getDateLocale(locale),
            { dateStyle: "medium" },
          ),
        })
      : null;

  const copyText = async (text: string, feedbackMessage: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      onNotifyCopied?.(feedbackMessage);
    } catch {
      // Silencioso si el navegador bloquea el portapapeles en contextos restringidos.
    }
  };

  const handleDownloadBackupCodes = () => {
    if (!revealedBackupCodes || revealedBackupCodes.length === 0) return;
    if (typeof document === "undefined" || typeof URL === "undefined") return;

    const blob = new Blob([`${revealedBackupCodes.join("\n")}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dolynation-backup-codes.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleConfirmSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = confirmCode.trim();
    if (!trimmed) {
      setConfirmError(tm.confirmCodeRequired);
      return;
    }
    setConfirmError(null);
    const ok = await onConfirmSetup(trimmed);
    if (ok) {
      setConfirmCode("");
      setActiveActionPanel(null);
    }
  };

  const handleRegenerateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = regenerateCode.trim();
    if (!trimmed) {
      setRegenerateError(tm.confirmCodeRequired);
      return;
    }
    setRegenerateError(null);
    const ok = await onRegenerateBackupCodes(trimmed);
    if (ok) {
      setRegenerateCode("");
      setActiveActionPanel(null);
    }
  };

  const handleDisableSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedCode = disableCode.trim();
    if (!trimmedCode) {
      setDisableError(tm.confirmCodeRequired);
      return;
    }
    setDisableError(null);
    const ok = await onDisableMfa({
      code: trimmedCode,
      ...(hasLocalPassword && disablePassword.trim()
        ? { password: disablePassword }
        : {}),
    });
    if (ok) {
      setDisablePassword("");
      setDisableCode("");
      setActiveActionPanel(null);
    }
  };

  return (
    <Card
      id="security-mfa"
      padding="lg"
      as="section"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Icon name="shield" size="md" className="text-heading" />
            <Heading as="h2" variant="subsection">
              {tm.title}
            </Heading>
            <Badge variant={isEnabled ? "success" : "secondary"}>
              {isEnabled ? tm.statusEnabled : tm.statusDisabled}
            </Badge>
          </div>
          <Text variant="small" tone="muted">
            {tm.subtitle}
          </Text>
          {isEnabled && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="outline">
                {formatMessage(tm.backupCodesRemaining, {
                  count: mfaStatus?.backupCodesRemaining ?? 0,
                })}
              </Badge>
              {enabledSinceLabel && (
                <Text variant="caption" tone="subtle">
                  {enabledSinceLabel}
                </Text>
              )}
            </div>
          )}
        </div>

        {!isEnabled && !mfaSetup && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isManagingMfa}
            leftIcon={<Icon name="key-round" size="xs" />}
            onClick={() => {
              void onStartSetup();
            }}
          >
            {isManagingMfa ? tm.startingSetupButton : tm.setupButton}
          </Button>
        )}
      </div>

      {!isEnabled && mfaSetup && (
        <>
          <Divider />
          <div className="flex flex-col gap-4 rounded-base border border-default bg-neutral-secondary-soft p-4">
            <div className="flex flex-col gap-1">
              <Heading as="h3" variant="card">
                {tm.setupTitle}
              </Heading>
              <Text variant="small" tone="muted">
                {tm.setupStepScan}
              </Text>
            </div>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex shrink-0 justify-center">
                <TotpQrCode
                  value={mfaSetup.otpauthUrl}
                  label={tm.qrAriaLabel}
                  size={180}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Text
                    variant="caption"
                    tone="muted"
                    className="font-semibold uppercase"
                  >
                    {tm.manualKeyLabel}
                  </Text>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="break-all rounded-xs border border-default bg-neutral-primary-soft px-2.5 py-1.5 font-mono text-xs text-heading">
                      {mfaSetup.secret}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Icon name="copy" size="xs" />}
                      onClick={() => {
                        void copyText(mfaSetup.secret, tm.keyCopiedToast);
                      }}
                    >
                      {tm.copyKeyButton}
                    </Button>
                  </div>
                </div>

                <form
                  onSubmit={handleConfirmSubmit}
                  noValidate
                  className="flex flex-col gap-3 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <Input
                      id="mfa-confirm-code"
                      name="confirmCode"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      label={tm.confirmCodeLabel}
                      placeholder={tm.confirmCodePlaceholder}
                      value={confirmCode}
                      disabled={isManagingMfa}
                      required
                      error={confirmError ?? undefined}
                      className="font-mono tracking-wider"
                      onChange={(event) => {
                        setConfirmCode(event.target.value);
                        setConfirmError(null);
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      isLoading={isManagingMfa}
                    >
                      {isManagingMfa
                        ? tm.confirmingButton
                        : tm.confirmEnableButton}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      disabled={isManagingMfa}
                      onClick={() => {
                        setConfirmCode("");
                        setConfirmError(null);
                        onCancelSetup();
                      }}
                    >
                      {tm.cancelSetupButton}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {revealedBackupCodes && revealedBackupCodes.length > 0 && (
        <div className="flex flex-col gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4">
          <Alert variant="warning" title={tm.backupCodesTitle}>
            {tm.backupCodesWarning}
          </Alert>

          <div
            data-testid="mfa-backup-codes-list"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {revealedBackupCodes.map((code) => (
              <code
                key={code}
                className="rounded-xs border border-default bg-neutral-primary-soft px-3 py-2 text-center font-mono text-sm font-semibold tracking-wider text-heading"
              >
                {code}
              </code>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Icon name="copy" size="xs" />}
              onClick={() => {
                void copyText(
                  revealedBackupCodes.join("\n"),
                  tm.codesCopiedToast,
                );
              }}
            >
              {tm.copyAllCodesButton}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Icon name="download" size="xs" />}
              onClick={handleDownloadBackupCodes}
            >
              {tm.downloadCodesButton}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onDismissBackupCodes}
            >
              {tm.dismissCodesButton}
            </Button>
          </div>
        </div>
      )}

      {isEnabled && (
        <>
          <Divider />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant={
                activeActionPanel === "regenerate" ? "secondary" : "outline"
              }
              size="sm"
              disabled={isManagingMfa}
              leftIcon={<Icon name="refresh" size="xs" />}
              onClick={() => {
                setRegenerateError(null);
                setDisableError(null);
                setActiveActionPanel((prev) =>
                  prev === "regenerate" ? null : "regenerate",
                );
              }}
            >
              {tm.regenerateToggleButton}
            </Button>

            <Button
              type="button"
              variant={activeActionPanel === "disable" ? "danger" : "outline"}
              size="sm"
              disabled={isManagingMfa}
              leftIcon={<Icon name="shield-off" size="xs" />}
              onClick={() => {
                setRegenerateError(null);
                setDisableError(null);
                setActiveActionPanel((prev) =>
                  prev === "disable" ? null : "disable",
                );
              }}
            >
              {tm.disableToggleButton}
            </Button>
          </div>

          {activeActionPanel === "regenerate" && (
            <form
              onSubmit={handleRegenerateSubmit}
              noValidate
              className="flex flex-col gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4"
            >
              <Text variant="small" tone="muted">
                {tm.regenerateDesc}
              </Text>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    id="mfa-regenerate-code"
                    name="regenerateCode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    label={tm.regenerateCodeLabel}
                    placeholder={tm.confirmCodePlaceholder}
                    value={regenerateCode}
                    disabled={isManagingMfa}
                    required
                    error={regenerateError ?? undefined}
                    className="font-mono tracking-wider"
                    onChange={(event) => {
                      setRegenerateCode(event.target.value);
                      setRegenerateError(null);
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={isManagingMfa}
                  >
                    {isManagingMfa
                      ? tm.regeneratingButton
                      : tm.regenerateSubmitButton}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={isManagingMfa}
                    onClick={() => {
                      setRegenerateCode("");
                      setRegenerateError(null);
                      setActiveActionPanel(null);
                    }}
                  >
                    {tm.cancelSetupButton}
                  </Button>
                </div>
              </div>
            </form>
          )}

          {activeActionPanel === "disable" && (
            <form
              onSubmit={handleDisableSubmit}
              noValidate
              className="flex flex-col gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4"
            >
              <Text variant="small" tone="muted">
                {hasLocalPassword ? tm.disableDesc : tm.disableDescOAuth}
              </Text>
              <div
                className={
                  hasLocalPassword
                    ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                    : "grid grid-cols-1 gap-3"
                }
              >
                {hasLocalPassword && (
                  <PasswordInput
                    id="mfa-disable-password"
                    name="disablePassword"
                    autoComplete="current-password"
                    label={tm.disablePasswordLabel}
                    placeholder={tm.disablePasswordPlaceholder}
                    value={disablePassword}
                    disabled={isManagingMfa}
                    onChange={(event) => setDisablePassword(event.target.value)}
                  />
                )}
                <Input
                  id="mfa-disable-code"
                  name="disableCode"
                  inputMode="text"
                  autoComplete="one-time-code"
                  label={tm.disableCodeLabel}
                  placeholder={tm.disableCodePlaceholder}
                  value={disableCode}
                  disabled={isManagingMfa}
                  required
                  error={disableError ?? undefined}
                  className="font-mono tracking-wider"
                  onChange={(event) => {
                    setDisableCode(event.target.value);
                    setDisableError(null);
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  variant="danger"
                  size="md"
                  isLoading={isManagingMfa}
                >
                  {isManagingMfa ? tm.disablingButton : tm.disableSubmitButton}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isManagingMfa}
                  onClick={() => {
                    setDisablePassword("");
                    setDisableCode("");
                    setDisableError(null);
                    setActiveActionPanel(null);
                  }}
                >
                  {tm.cancelSetupButton}
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </Card>
  );
}

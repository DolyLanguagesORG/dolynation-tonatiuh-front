"use client";

import { type FormEvent, useState } from "react";

import {
  Alert,
  Badge,
  Button,
  Card,
  ChoiceChip,
  Divider,
  Heading,
  Icon,
  Input,
  PasswordInput,
  Select,
  Text,
} from "@/components/ui";
import { type Dictionary, formatMessage, type Locale } from "@/i18n";
import {
  getDateLocale,
  type PhoneRecoveryChannel,
  type RecoveryStatusResponse,
  type RemoveRecoveryMethodInput,
  SECURITY_QUESTION_KEYS,
  type SecurityQuestionKey,
  type SetSecurityQuestionInput,
  type StartRecoveryPhoneInput,
} from "@/lib";

const E164_PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

export interface PendingPhoneVerificationState {
  channel: PhoneRecoveryChannel;
  phoneE164: string;
  maskedPhone: string | null;
  expiresInMinutes: number;
  devCode?: string;
}

export interface SecurityRecoveryCardProps {
  t: Dictionary;
  locale: Locale;
  recoveryStatus: RecoveryStatusResponse | null;
  pendingPhoneVerification: PendingPhoneVerificationState | null;
  isManagingRecovery: boolean;
  onSaveSecurityQuestion: (input: SetSecurityQuestionInput) => Promise<boolean>;
  onRemoveSecurityQuestion: (
    input: RemoveRecoveryMethodInput,
  ) => Promise<boolean>;
  onStartPhoneVerification: (
    input: StartRecoveryPhoneInput,
  ) => Promise<boolean>;
  onConfirmPhoneVerification: (code: string) => Promise<boolean>;
  onCancelPhoneVerification: () => void;
  onRemoveRecoveryPhone: (input: RemoveRecoveryMethodInput) => Promise<boolean>;
}

/**
 * Tarjeta de `/profile` para consultar el estado de los 4 canales de
 * recuperación (correo, pregunta secreta, SMS y llamada) y configurar
 * pregunta secreta y teléfono E.164 verificado.
 */
export function SecurityRecoveryCard({
  t,
  locale,
  recoveryStatus,
  pendingPhoneVerification,
  isManagingRecovery,
  onSaveSecurityQuestion,
  onRemoveSecurityQuestion,
  onStartPhoneVerification,
  onConfirmPhoneVerification,
  onCancelPhoneVerification,
  onRemoveRecoveryPhone,
}: SecurityRecoveryCardProps) {
  const tr = t.profile.security.recovery;

  const [selectedQuestion, setSelectedQuestion] =
    useState<SecurityQuestionKey | "">(
      recoveryStatus?.securityQuestionKey ?? "",
    );
  const [questionOverride, setQuestionOverride] = useState<
    SecurityQuestionKey | "" | null
  >(null);
  const [questionAnswer, setQuestionAnswer] = useState("");
  const [questionPassword, setQuestionPassword] = useState("");
  const [questionError, setQuestionError] = useState<string | null>(null);

  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneChannel, setPhoneChannel] = useState<PhoneRecoveryChannel>("sms");
  const [phonePassword, setPhonePassword] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const activeQuestionKey =
    questionOverride ??
    (selectedQuestion || recoveryStatus?.securityQuestionKey || "");

  const hasLocalPassword = recoveryStatus?.hasLocalPassword === true;
  const questionConfigured = Boolean(
    recoveryStatus?.securityQuestionConfigured,
  );
  const phoneConfigured = Boolean(recoveryStatus?.phoneConfigured);
  const phoneAvailable = recoveryStatus?.phoneChannelsAvailable ?? true;

  const dateLocale = getDateLocale(locale);
  const questionUpdatedLabel = recoveryStatus?.securityQuestionUpdatedAt
    ? formatMessage(tr.updatedAtLabel, {
        date: new Date(
          recoveryStatus.securityQuestionUpdatedAt,
        ).toLocaleDateString(dateLocale),
      })
    : null;
  const phoneVerifiedLabel = recoveryStatus?.phoneVerifiedAt
    ? formatMessage(tr.verifiedAtLabel, {
        date: new Date(recoveryStatus.phoneVerifiedAt).toLocaleDateString(
          dateLocale,
        ),
      })
    : null;

  const statusBadge = !hasLocalPassword
    ? { variant: "secondary" as const, label: tr.badgeUnavailable }
    : questionConfigured && phoneConfigured
      ? { variant: "success" as const, label: tr.badgeConfigured }
      : { variant: "outline" as const, label: tr.badgePartial };

  const questionOptions = [
    { value: "", label: tr.questionSelectPlaceholder },
    ...SECURITY_QUESTION_KEYS.map((key) => ({
      value: key,
      label: tr.questions[key],
    })),
  ];

  const handleSaveQuestionSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!activeQuestionKey) {
      setQuestionError(tr.questionRequiredError);
      return;
    }
    const trimmedAnswer = questionAnswer.trim();
    if (trimmedAnswer.length < 2) {
      setQuestionError(tr.questionAnswerRequiredError);
      return;
    }
    if (!questionPassword.trim()) {
      setQuestionError(tr.questionPasswordRequiredError);
      return;
    }
    setQuestionError(null);
    const ok = await onSaveSecurityQuestion({
      questionKey: activeQuestionKey,
      answer: trimmedAnswer,
      currentPassword: questionPassword,
    });
    if (ok) {
      setQuestionAnswer("");
      setQuestionPassword("");
    }
  };

  const handleRemoveQuestionClick = async () => {
    if (!questionPassword.trim()) {
      setQuestionError(tr.questionPasswordRequiredError);
      return;
    }
    setQuestionError(null);
    const ok = await onRemoveSecurityQuestion({
      currentPassword: questionPassword,
    });
    if (ok) {
      setQuestionOverride("");
      setSelectedQuestion("");
      setQuestionAnswer("");
      setQuestionPassword("");
    }
  };

  const handleStartPhoneSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedPhone = phoneNumber.trim();
    if (!E164_PHONE_REGEX.test(trimmedPhone)) {
      setPhoneError(tr.phoneInvalidError);
      return;
    }
    if (!phonePassword.trim()) {
      setPhoneError(tr.phonePasswordRequiredError);
      return;
    }
    setPhoneError(null);
    const ok = await onStartPhoneVerification({
      phoneE164: trimmedPhone,
      channel: phoneChannel,
      currentPassword: phonePassword,
    });
    if (ok) {
      setPhonePassword("");
      setPhoneCode("");
    }
  };

  const handleConfirmPhoneSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const trimmedCode = phoneCode.trim();
    if (trimmedCode.length < 6) {
      setPhoneError(tr.phoneCodeRequiredError);
      return;
    }
    setPhoneError(null);
    const ok = await onConfirmPhoneVerification(trimmedCode);
    if (ok) {
      setPhoneCode("");
      setPhoneNumber("");
    }
  };

  const handleRemovePhoneClick = async () => {
    if (!phonePassword.trim()) {
      setPhoneError(tr.phonePasswordRequiredError);
      return;
    }
    setPhoneError(null);
    const ok = await onRemoveRecoveryPhone({
      currentPassword: phonePassword,
    });
    if (ok) {
      setPhonePassword("");
      setPhoneNumber("");
      setPhoneCode("");
    }
  };

  if (!hasLocalPassword) {
    return null;
  }

  return (
    <Card
      id="security-recovery"
      padding="lg"
      as="section"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Icon name="key-round" size="md" className="text-heading" />
            <Heading as="h2" variant="subsection">
              {tr.title}
            </Heading>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
          <Text variant="small" tone="muted">
            {tr.subtitle}
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Text
          variant="caption"
          tone="muted"
          className="font-semibold uppercase"
        >
          {tr.channelsLabel}
        </Text>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between gap-2 rounded-base border border-default bg-neutral-secondary-soft px-3 py-2">
            <div className="flex items-center gap-2">
              <Icon name="mail" size="sm" className="text-heading" />
              <Text variant="small" className="font-medium text-heading">
                {tr.channelEmail}
              </Text>
            </div>
            <Badge variant={hasLocalPassword ? "success" : "secondary"}>
              {hasLocalPassword ? tr.channelEmailActive : tr.badgeUnavailable}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-base border border-default bg-neutral-secondary-soft px-3 py-2">
            <div className="flex items-center gap-2">
              <Icon name="help-circle" size="sm" className="text-heading" />
              <Text variant="small" className="font-medium text-heading">
                {tr.channelQuestion}
              </Text>
            </div>
            <Badge variant={questionConfigured ? "success" : "outline"}>
              {questionConfigured
                ? tr.channelQuestionConfigured
                : tr.channelQuestionUnconfigured}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-base border border-default bg-neutral-secondary-soft px-3 py-2">
            <div className="flex items-center gap-2">
              <Icon name="message-circle" size="sm" className="text-heading" />
              <Text variant="small" className="font-medium text-heading">
                {tr.channelSms}
              </Text>
            </div>
            <Badge
              variant={
                !phoneAvailable
                  ? "secondary"
                  : phoneConfigured
                    ? "success"
                    : "outline"
              }
            >
              {!phoneAvailable
                ? tr.channelPhoneUnavailable
                : phoneConfigured && recoveryStatus?.maskedPhone
                  ? formatMessage(tr.channelPhoneConfigured, {
                      phone: recoveryStatus.maskedPhone,
                    })
                  : tr.channelPhoneUnconfigured}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-base border border-default bg-neutral-secondary-soft px-3 py-2">
            <div className="flex items-center gap-2">
              <Icon name="volume-2" size="sm" className="text-heading" />
              <Text variant="small" className="font-medium text-heading">
                {tr.channelVoice}
              </Text>
            </div>
            <Badge
              variant={
                !phoneAvailable
                  ? "secondary"
                  : phoneConfigured
                    ? "success"
                    : "outline"
              }
            >
              {!phoneAvailable
                ? tr.channelPhoneUnavailable
                : phoneConfigured && recoveryStatus?.maskedPhone
                  ? formatMessage(tr.channelPhoneConfigured, {
                      phone: recoveryStatus.maskedPhone,
                    })
                  : tr.channelPhoneUnconfigured}
            </Badge>
          </div>
        </div>
      </div>

      {!hasLocalPassword ? (
        <Alert variant="info">{tr.oauthOnlyNotice}</Alert>
      ) : (
        <>
          <Divider />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Heading as="h3" variant="card">
                  {tr.questionSectionTitle}
                </Heading>
                {questionUpdatedLabel && (
                  <Text variant="caption" tone="subtle">
                    {questionUpdatedLabel}
                  </Text>
                )}
              </div>

              {questionError && (
                <Alert
                  variant="error"
                  onDismiss={() => setQuestionError(null)}
                >
                  {questionError}
                </Alert>
              )}

              <form
                onSubmit={handleSaveQuestionSubmit}
                noValidate
                className="flex flex-col gap-3"
              >
                <Select
                  id="recovery-question-key"
                  name="questionKey"
                  label={tr.questionSelectLabel}
                  options={questionOptions}
                  value={activeQuestionKey}
                  disabled={isManagingRecovery}
                  onChange={(event) => {
                    const value = event.target.value as
                      | SecurityQuestionKey
                      | "";
                    setQuestionOverride(value);
                    setSelectedQuestion(value);
                    if (questionError) setQuestionError(null);
                  }}
                />

                <PasswordInput
                  id="recovery-question-answer"
                  name="securityAnswer"
                  label={tr.questionAnswerLabel}
                  placeholder={tr.questionAnswerPlaceholder}
                  value={questionAnswer}
                  disabled={isManagingRecovery}
                  showLabel={t.auth.resetPassword.showPassword}
                  hideLabel={t.auth.resetPassword.hidePassword}
                  onChange={(event) => {
                    setQuestionAnswer(event.target.value);
                    if (questionError) setQuestionError(null);
                  }}
                />

                <PasswordInput
                  id="recovery-question-password"
                  name="questionCurrentPassword"
                  autoComplete="current-password"
                  label={tr.questionPasswordLabel}
                  placeholder={tr.questionPasswordPlaceholder}
                  value={questionPassword}
                  disabled={isManagingRecovery}
                  showLabel={t.auth.resetPassword.showPassword}
                  hideLabel={t.auth.resetPassword.hidePassword}
                  onChange={(event) => {
                    setQuestionPassword(event.target.value);
                    if (questionError) setQuestionError(null);
                  }}
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isManagingRecovery}
                    leftIcon={<Icon name="save" size="xs" />}
                  >
                    {isManagingRecovery
                      ? tr.questionSavingButton
                      : tr.questionSaveButton}
                  </Button>

                  {questionConfigured && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isManagingRecovery}
                      leftIcon={<Icon name="trash" size="xs" />}
                      onClick={() => {
                        void handleRemoveQuestionClick();
                      }}
                    >
                      {isManagingRecovery
                        ? tr.questionRemovingButton
                        : tr.questionRemoveButton}
                    </Button>
                  )}
                </div>
              </form>
            </div>

            <div className="flex flex-col gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Heading as="h3" variant="card">
                  {tr.phoneSectionTitle}
                </Heading>
                {phoneVerifiedLabel && (
                  <Text variant="caption" tone="subtle">
                    {phoneVerifiedLabel}
                  </Text>
                )}
              </div>

              {phoneError && (
                <Alert variant="error" onDismiss={() => setPhoneError(null)}>
                  {phoneError}
                </Alert>
              )}

              {!phoneAvailable ? (
                <Alert variant="info">{tr.channelPhoneUnavailable}</Alert>
              ) : pendingPhoneVerification ? (
                <form
                  onSubmit={handleConfirmPhoneSubmit}
                  noValidate
                  className="flex flex-col gap-3"
                >
                  {pendingPhoneVerification.devCode && (
                    <Alert variant="info">
                      {formatMessage(tr.devCodeNotice, {
                        code: pendingPhoneVerification.devCode,
                      })}
                    </Alert>
                  )}

                  <Input
                    id="recovery-phone-code"
                    name="phoneOtpCode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    label={tr.phoneCodeLabel}
                    placeholder={tr.phoneCodePlaceholder}
                    value={phoneCode}
                    disabled={isManagingRecovery}
                    onChange={(event) => {
                      setPhoneCode(event.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isManagingRecovery}
                      leftIcon={<Icon name="check" size="xs" />}
                    >
                      {isManagingRecovery
                        ? tr.phoneConfirmingButton
                        : tr.phoneConfirmButton}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isManagingRecovery}
                      onClick={() => {
                        setPhoneCode("");
                        setPhoneError(null);
                        onCancelPhoneVerification();
                      }}
                    >
                      {tr.phoneCancelConfirmButton}
                    </Button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleStartPhoneSubmit}
                  noValidate
                  className="flex flex-col gap-3"
                >
                  <Input
                    id="recovery-phone-number"
                    name="phoneE164"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    label={tr.phoneNumberLabel}
                    placeholder={tr.phoneNumberPlaceholder}
                    value={phoneNumber}
                    disabled={isManagingRecovery}
                    onChange={(event) => {
                      setPhoneNumber(event.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                  />

                  <div className="flex flex-col gap-1.5">
                    <Text variant="caption" tone="muted" className="font-medium">
                      {tr.phoneChannelLabel}
                    </Text>
                    <div
                      role="radiogroup"
                      aria-label={tr.phoneChannelLabel}
                      className="flex flex-wrap gap-2"
                    >
                      <ChoiceChip
                        size="sm"
                        selectionRole="radio"
                        selected={phoneChannel === "sms"}
                        disabled={isManagingRecovery}
                        onClick={() => setPhoneChannel("sms")}
                      >
                        {tr.phoneChannelSms}
                      </ChoiceChip>
                      <ChoiceChip
                        size="sm"
                        selectionRole="radio"
                        selected={phoneChannel === "voice"}
                        disabled={isManagingRecovery}
                        onClick={() => setPhoneChannel("voice")}
                      >
                        {tr.phoneChannelVoice}
                      </ChoiceChip>
                    </div>
                  </div>

                  <PasswordInput
                    id="recovery-phone-password"
                    name="phoneCurrentPassword"
                    autoComplete="current-password"
                    label={tr.phonePasswordLabel}
                    placeholder={tr.phonePasswordPlaceholder}
                    value={phonePassword}
                    disabled={isManagingRecovery}
                    showLabel={t.auth.resetPassword.showPassword}
                    hideLabel={t.auth.resetPassword.hidePassword}
                    onChange={(event) => {
                      setPhonePassword(event.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={isManagingRecovery}
                      leftIcon={<Icon name="smartphone" size="xs" />}
                    >
                      {isManagingRecovery
                        ? tr.phoneSendingCodeButton
                        : tr.phoneSendCodeButton}
                    </Button>

                    {phoneConfigured && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isManagingRecovery}
                        leftIcon={<Icon name="trash" size="xs" />}
                        onClick={() => {
                          void handleRemovePhoneClick();
                        }}
                      >
                        {isManagingRecovery
                          ? tr.phoneRemovingButton
                          : tr.phoneRemoveButton}
                      </Button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

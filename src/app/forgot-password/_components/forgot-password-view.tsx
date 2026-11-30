"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { FloatingLocaleSelector } from "@/components/layout/floating-locale-selector";
import { TurnstileField, useTurnstile } from "@/components/security";
import {
  ActionLink,
  Alert,
  Badge,
  Button,
  Card,
  ChoiceChip,
  Container,
  Eyebrow,
  Heading,
  Icon,
  Input,
  PasswordInput,
  Text,
} from "@/components/ui";
import { formatMessage, useLocale } from "@/i18n";
import {
  ApiClientError,
  authService,
  ErrorCode,
  type PhoneRecoveryChannel,
  type RecoveryPublicOptionsResponse,
  resolveErrorMessage,
} from "@/lib";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RecoveryChannel = "email" | "question" | "sms" | "voice";

interface PhoneCodeSession {
  channel: PhoneRecoveryChannel;
  maskedPhone: string | null;
  expiresInMinutes: number;
  devCode?: string;
}

/**
 * Vista `/forgot-password` multi-canal: correo electrónico (por defecto),
 * pregunta secreta, SMS y llamada telefónica con redirección a `/reset-password?token=...`.
 */
export function ForgotPasswordView() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const fp = t.auth.forgotPassword;
  const captcha = useTurnstile("forgot_password");

  const [selectedChannel, setSelectedChannel] =
    useState<RecoveryChannel>("email");
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<{ message: string } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingOptions, setIsCheckingOptions] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const [recoveryOptions, setRecoveryOptions] =
    useState<RecoveryPublicOptionsResponse | null>(null);
  const [optionsEmail, setOptionsEmail] = useState<string>("");

  const [securityAnswer, setSecurityAnswer] = useState("");
  const [answerError, setAnswerError] = useState<string | null>(null);

  const [phoneCodeSession, setPhoneCodeSession] =
    useState<PhoneCodeSession | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);

  const trimmedEmail = email.trim().toLowerCase();
  const activeOptions =
    optionsEmail === trimmedEmail && recoveryOptions ? recoveryOptions : null;

  const extractApiError = (err: unknown) => ({
    message:
      err instanceof ApiClientError
        ? err.getUserMessage(locale)
        : resolveErrorMessage(ErrorCode.UNKNOWN_ERROR, locale),
  });

  const validateEmailOrReport = (): string | null => {
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFieldError(fp.invalidEmailError);
      return null;
    }
    setFieldError(null);
    return trimmedEmail;
  };

  const fetchRecoveryOptions = async (targetEmail: string) => {
    setApiError(null);
    setIsCheckingOptions(true);
    try {
      const captchaToken = await captcha.execute("forgot_password");
      const res = await authService.getRecoveryOptions(
        { email: targetEmail },
        captchaToken ? { captchaToken } : undefined,
      );
      setRecoveryOptions(res.data);
      setOptionsEmail(targetEmail);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      captcha.reset();
      setIsCheckingOptions(false);
    }
  };

  const handleSelectChannel = (channel: RecoveryChannel) => {
    setSelectedChannel(channel);
    setApiError(null);
    setAnswerError(null);
    setOtpError(null);
    setPhoneCodeSession(null);
    setOtpCode("");
    if (
      channel !== "email" &&
      EMAIL_REGEX.test(trimmedEmail) &&
      optionsEmail !== trimmedEmail &&
      !isCheckingOptions
    ) {
      void fetchRecoveryOptions(trimmedEmail);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = validateEmailOrReport();
    if (!targetEmail) return;

    setApiError(null);
    setIsSubmitting(true);
    try {
      const captchaToken = await captcha.execute("forgot_password");
      if (captchaToken) {
        await authService.forgotPassword(
          { email: targetEmail },
          { captchaToken },
        );
      } else {
        await authService.forgotPassword({ email: targetEmail });
      }
      setEmailSent(true);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      captcha.reset();
      setIsSubmitting(false);
    }
  };

  const handleQuestionSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = validateEmailOrReport();
    if (!targetEmail) return;

    const trimmedAnswer = securityAnswer.trim();
    if (!trimmedAnswer) {
      setAnswerError(fp.questionAnswerRequiredError);
      return;
    }

    setAnswerError(null);
    setApiError(null);
    setIsSubmitting(true);
    try {
      const captchaToken = await captcha.execute("forgot_password");
      const res = await authService.verifyRecoverySecurityQuestion(
        { email: targetEmail, answer: trimmedAnswer },
        captchaToken ? { captchaToken } : undefined,
      );
      router.push(
        `/reset-password?token=${encodeURIComponent(res.data.resetToken)}`,
      );
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      captcha.reset();
      setIsSubmitting(false);
    }
  };

  const handleRequestPhoneCode = async (channel: PhoneRecoveryChannel) => {
    const targetEmail = validateEmailOrReport();
    if (!targetEmail) return;

    setOtpError(null);
    setApiError(null);
    setIsSubmitting(true);
    try {
      const captchaToken = await captcha.execute("forgot_password");
      const res = await authService.requestPhoneRecoveryCode(
        { email: targetEmail, channel },
        captchaToken ? { captchaToken } : undefined,
      );
      setPhoneCodeSession({
        channel: res.data.channel,
        maskedPhone: res.data.maskedPhone,
        expiresInMinutes: res.data.expiresInMinutes,
        ...(res.data.devCode ? { devCode: res.data.devCode } : {}),
      });
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      captcha.reset();
      setIsSubmitting(false);
    }
  };

  const handleVerifyPhoneSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetEmail = validateEmailOrReport();
    if (!targetEmail) return;
    if (selectedChannel !== "sms" && selectedChannel !== "voice") return;

    const trimmedOtp = otpCode.trim();
    if (!trimmedOtp) {
      setOtpError(fp.phoneCodeRequiredError);
      return;
    }

    setOtpError(null);
    setApiError(null);
    setIsSubmitting(true);
    try {
      const captchaToken = await captcha.execute("forgot_password");
      const res = await authService.verifyPhoneRecoveryCode(
        { email: targetEmail, channel: selectedChannel, code: trimmedOtp },
        captchaToken ? { captchaToken } : undefined,
      );
      router.push(
        `/reset-password?token=${encodeURIComponent(res.data.resetToken)}`,
      );
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      captcha.reset();
      setIsSubmitting(false);
    }
  };

  const getHeaderBadge = () => {
    if (selectedChannel === "email") {
      return {
        variant: emailSent ? ("primary" as const) : ("outline" as const),
        label: emailSent ? fp.badgeSent : fp.badgeValidity,
      };
    }
    if (selectedChannel === "question") {
      return {
        variant: "outline" as const,
        label: fp.questionBadge,
      };
    }
    return {
      variant: "outline" as const,
      label: fp.phoneBadge,
    };
  };

  const headerBadge = getHeaderBadge();
  const isBusy = isSubmitting || isCheckingOptions;

  return (
    <>
      <FloatingLocaleSelector />

      <Container
        size="sm"
        className="flex flex-col items-center pt-20 pb-6 sm:pt-10 sm:pb-10"
      >
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <Eyebrow tone="muted">{fp.eyebrow}</Eyebrow>
          <Heading as="h1" id="main-heading" variant="display">
            {fp.title}
          </Heading>
          <Text variant="lead" tone="muted" className="max-w-md">
            {fp.subtitle}
          </Text>
        </div>

        <Card padding="lg" className="w-full max-w-lg">
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <Eyebrow tone="muted">{fp.cardEyebrow}</Eyebrow>
              <Badge variant={headerBadge.variant}>{headerBadge.label}</Badge>
            </div>

            {apiError && (
              <Alert
                variant="error"
                title={fp.errorTitle}
                onDismiss={() => setApiError(null)}
              >
                {apiError.message}
              </Alert>
            )}

            {selectedChannel === "email" && emailSent ? (
              <div className="flex flex-col gap-5">
                <Alert variant="success" title={fp.successTitle}>
                  {formatMessage(fp.successBody, {
                    email: trimmedEmail,
                  })}
                </Alert>

                <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEmailSent(false)}
                  >
                    {fp.tryAnotherButton}
                  </Button>
                  <ActionLink
                    href="/login"
                    variant="primary"
                    size="sm"
                    leftIcon={<Icon name="arrow-left" size="xs" />}
                  >
                    {fp.backToLoginButton}
                  </ActionLink>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Text
                    variant="caption"
                    tone="muted"
                    className="font-semibold uppercase"
                  >
                    {fp.channelsHeading}
                  </Text>
                  <div
                    role="radiogroup"
                    aria-label={fp.channelsHeading}
                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    <ChoiceChip
                      size="sm"
                      selectionRole="radio"
                      selected={selectedChannel === "email"}
                      disabled={isBusy}
                      onClick={() => handleSelectChannel("email")}
                    >
                      {fp.channelEmailLabel}
                    </ChoiceChip>
                    <ChoiceChip
                      size="sm"
                      selectionRole="radio"
                      selected={selectedChannel === "question"}
                      disabled={isBusy}
                      onClick={() => handleSelectChannel("question")}
                    >
                      {fp.channelQuestionLabel}
                    </ChoiceChip>
                    <ChoiceChip
                      size="sm"
                      selectionRole="radio"
                      selected={selectedChannel === "sms"}
                      disabled={isBusy}
                      onClick={() => handleSelectChannel("sms")}
                    >
                      {fp.channelSmsLabel}
                    </ChoiceChip>
                    <ChoiceChip
                      size="sm"
                      selectionRole="radio"
                      selected={selectedChannel === "voice"}
                      disabled={isBusy}
                      onClick={() => handleSelectChannel("voice")}
                    >
                      {fp.channelVoiceLabel}
                    </ChoiceChip>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Input
                    id="forgot-password-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    label={fp.emailLabel}
                    placeholder={fp.emailPlaceholder}
                    value={email}
                    disabled={isBusy}
                    required
                    error={fieldError ?? undefined}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                  />

                  {selectedChannel !== "email" && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isCheckingOptions}
                        disabled={isSubmitting}
                        leftIcon={<Icon name="refresh" size="xs" />}
                        onClick={() => {
                          const valid = validateEmailOrReport();
                          if (valid) {
                            void fetchRecoveryOptions(valid);
                          }
                        }}
                      >
                        {isCheckingOptions
                          ? fp.checkingOptionsButton
                          : fp.checkOptionsButton}
                      </Button>

                      {activeOptions && (
                        <Badge
                          variant={
                            (selectedChannel === "question" &&
                              activeOptions.securityQuestion) ||
                            ((selectedChannel === "sms" ||
                              selectedChannel === "voice") &&
                              activeOptions.phoneChannelsAvailable &&
                              (selectedChannel === "sms"
                                ? activeOptions.sms
                                : activeOptions.voice))
                              ? "success"
                              : "secondary"
                          }
                        >
                          {selectedChannel === "question"
                            ? activeOptions.securityQuestion
                              ? fp.channelAvailableBadge
                              : fp.channelNotConfiguredBadge
                            : !activeOptions.phoneChannelsAvailable
                              ? fp.channelUnavailableBadge
                              : (
                                  selectedChannel === "sms"
                                    ? activeOptions.sms
                                    : activeOptions.voice
                                )
                                ? fp.channelAvailableBadge
                                : fp.channelNotConfiguredBadge}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                <TurnstileField containerRef={captcha.containerRef} />

                {selectedChannel === "email" && (
                  <form
                    onSubmit={handleEmailSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                  >
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      isLoading={isSubmitting}
                      rightIcon={<Icon name="arrow-right" size="md" />}
                      className="normal-case tracking-normal"
                    >
                      {isSubmitting ? fp.sendingButton : fp.submitButton}
                    </Button>
                  </form>
                )}

                {selectedChannel === "question" && (
                  <form
                    onSubmit={handleQuestionSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                  >
                    {!activeOptions ? (
                      <Alert variant="info">{fp.optionsNotCheckedHint}</Alert>
                    ) : !activeOptions.securityQuestion ||
                      !activeOptions.securityQuestionKey ? (
                      <Alert variant="info">
                        {fp.channelNotConfiguredHint}
                      </Alert>
                    ) : (
                      <>
                        <div className="rounded-base border border-default bg-neutral-secondary-soft p-3">
                          <Text
                            variant="caption"
                            tone="muted"
                            className="font-semibold uppercase"
                          >
                            {fp.questionPromptLabel}
                          </Text>
                          <Text
                            variant="small"
                            className="mt-1 font-medium text-heading"
                          >
                            {fp.questions[activeOptions.securityQuestionKey]}
                          </Text>
                        </div>

                        <PasswordInput
                          id="recovery-question-verify-answer"
                          name="securityAnswer"
                          label={fp.questionAnswerLabel}
                          placeholder={fp.questionAnswerPlaceholder}
                          value={securityAnswer}
                          disabled={isBusy}
                          required
                          error={answerError ?? undefined}
                          showLabel={t.auth.resetPassword.showPassword}
                          hideLabel={t.auth.resetPassword.hidePassword}
                          onChange={(event) => {
                            setSecurityAnswer(event.target.value);
                            if (answerError) setAnswerError(null);
                          }}
                        />

                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          fullWidth
                          isLoading={isSubmitting}
                          rightIcon={<Icon name="arrow-right" size="md" />}
                          className="normal-case tracking-normal"
                        >
                          {isSubmitting
                            ? fp.verifyingQuestionButton
                            : fp.verifyQuestionButton}
                        </Button>
                      </>
                    )}
                  </form>
                )}

                {(selectedChannel === "sms" || selectedChannel === "voice") && (
                  <div className="flex flex-col gap-4">
                    {activeOptions &&
                    !activeOptions.phoneChannelsAvailable ? (
                      <Alert variant="info">{fp.channelUnavailableHint}</Alert>
                    ) : activeOptions &&
                      !(selectedChannel === "sms"
                        ? activeOptions.sms
                        : activeOptions.voice) ? (
                      <Alert variant="info">
                        {fp.channelNotConfiguredHint}
                      </Alert>
                    ) : !phoneCodeSession ? (
                      <>
                        {activeOptions?.maskedPhone && (
                          <Text variant="small" tone="muted">
                            {formatMessage(fp.phoneTargetHint, {
                              phone: activeOptions.maskedPhone,
                            })}
                          </Text>
                        )}
                        <Button
                          type="button"
                          variant="primary"
                          size="lg"
                          fullWidth
                          isLoading={isSubmitting}
                          rightIcon={<Icon name="arrow-right" size="md" />}
                          className="normal-case tracking-normal"
                          onClick={() => {
                            void handleRequestPhoneCode(selectedChannel);
                          }}
                        >
                          {isSubmitting
                            ? fp.phoneSendingCodeButton
                            : fp.phoneSendCodeButton}
                        </Button>
                      </>
                    ) : (
                      <form
                        onSubmit={handleVerifyPhoneSubmit}
                        noValidate
                        className="flex flex-col gap-4"
                      >
                        {phoneCodeSession.maskedPhone && (
                          <Text variant="small" tone="muted">
                            {formatMessage(fp.phoneTargetHint, {
                              phone: phoneCodeSession.maskedPhone,
                            })}
                          </Text>
                        )}

                        {phoneCodeSession.devCode && (
                          <Alert variant="info">
                            {formatMessage(fp.devCodeNotice, {
                              code: phoneCodeSession.devCode,
                            })}
                          </Alert>
                        )}

                        <Input
                          id="recovery-phone-verify-code"
                          name="otpCode"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          label={fp.phoneCodeLabel}
                          placeholder={fp.phoneCodePlaceholder}
                          value={otpCode}
                          disabled={isBusy}
                          required
                          error={otpError ?? undefined}
                          onChange={(event) => {
                            setOtpCode(event.target.value);
                            if (otpError) setOtpError(null);
                          }}
                        />

                        <div className="flex flex-col gap-2">
                          <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            isLoading={isSubmitting}
                            rightIcon={<Icon name="arrow-right" size="md" />}
                            className="normal-case tracking-normal"
                          >
                            {isSubmitting
                              ? fp.phoneVerifyingCodeButton
                              : fp.phoneVerifyCodeButton}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              void handleRequestPhoneCode(selectedChannel);
                            }}
                          >
                            {fp.phoneResendCodeButton}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>

        <div className="mt-6 flex items-center gap-2 text-sm text-body">
          <span>{fp.rememberedPrompt}</span>
          <Link
            href="/login"
            className="font-semibold text-ink underline underline-offset-4 hover:text-muted"
          >
            {fp.signInLink}
          </Link>
        </div>
      </Container>
    </>
  );
}

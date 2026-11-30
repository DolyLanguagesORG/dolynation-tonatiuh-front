"use client";

import Link from "next/link";

import { AuthShell, OAuthProvidersSection } from "@/components/auth";
import { TurnstileField } from "@/components/security";
import { FloatingLocaleSelector } from "@/components/layout/floating-locale-selector";
import {
  Alert,
  Button,
  Checkbox,
  Icon,
  Input,
  PasswordInput,
  Text,
} from "@/components/ui";
import { formatMessage } from "@/i18n";
import { useLoginForm } from "@/app/login/_hooks/use-login-form";

/**
 * Vista interactiva de inicio de sesión alineada con el wireframe `02-iniciar-sesion.png`.
 */
export function LoginView() {
  const {
    t,
    captchaContainerRef,
    emailRef,
    passwordRef,
    mfaCodeRef,
    email,
    password,
    rememberDevice,
    setRememberDevice,
    mfaChallenge,
    mfaCode,
    mfaTouched,
    mfaCodeError,
    touched,
    fieldErrors,
    apiError,
    setApiError,
    infoNotice,
    setInfoNotice,
    isSubmitting,
    redirectTarget,
    registerHref,
    handleEmailChange,
    handlePasswordChange,
    handleEmailBlur,
    handlePasswordBlur,
    handleMfaCodeChange,
    handleMfaCodeBlur,
    handleCancelMfa,
    handleSubmit,
    handleMfaSubmit,
  } = useLoginForm();

  const shellTitle = mfaChallenge.active
    ? t.auth.login.mfa.title
    : t.auth.login.title;
  const shellSubtitle = mfaChallenge.active
    ? mfaChallenge.email
      ? formatMessage(t.auth.login.mfa.subtitleWithEmail, {
          email: mfaChallenge.email,
        })
      : t.auth.login.mfa.subtitleFallback
    : t.auth.login.subtitle;

  return (
    <AuthShell
      title={shellTitle}
      subtitle={shellSubtitle}
      maxWidthClass="max-w-[460px]"
      headerAction={<FloatingLocaleSelector />}
      footerPrompt={
        <>
          {t.auth.login.noAccountPrompt}{" "}
          <Link
            href={registerHref}
            className="font-bold text-ink underline underline-offset-4 transition-colors hover:text-muted"
          >
            {t.auth.login.registerLink}
          </Link>
        </>
      }
      legalLinks={[
        { href: "/terms", label: t.auth.login.academicTerms },
        { href: "/privacy", label: t.auth.login.privacyPolicy },
        { href: "/support", label: t.auth.login.technicalSupport },
      ]}
    >
      {infoNotice && (
        <Alert
          variant="info"
          title={infoNotice.title}
          onDismiss={() => setInfoNotice(null)}
        >
          {infoNotice.message}
        </Alert>
      )}

      {apiError && (
        <Alert
          variant="error"
          title={t.auth.login.errorBannerTitle}
          onDismiss={() => setApiError(null)}
        >
          {apiError.message}
        </Alert>
      )}

      {mfaChallenge.active ? (
        <form
          onSubmit={handleMfaSubmit}
          noValidate
          className="flex flex-col gap-4"
        >
          <div className="flex items-start gap-3 rounded-base border border-default bg-neutral-secondary-soft p-3.5">
            <Icon name="shield" size="md" className="mt-0.5 text-heading" />
            <Text variant="caption" tone="muted">
              {t.auth.login.mfa.codeHint}
            </Text>
          </div>

          <Input
            ref={mfaCodeRef}
            id="login-mfa-code"
            name="mfaCode"
            type="text"
            inputMode="text"
            autoComplete="one-time-code"
            autoFocus
            label={t.auth.login.mfa.codeLabel}
            placeholder={t.auth.login.mfa.codePlaceholder}
            value={mfaCode}
            disabled={isSubmitting}
            required
            error={mfaTouched ? mfaCodeError : undefined}
            className="font-mono tracking-wider"
            onChange={(event) => handleMfaCodeChange(event.target.value)}
            onBlur={handleMfaCodeBlur}
          />

          <div className="flex flex-col gap-2.5 pt-2">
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
                ? t.auth.login.mfa.submittingButton
                : t.auth.login.mfa.submitButton}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              disabled={isSubmitting}
              leftIcon={<Icon name="arrow-left" size="sm" />}
              onClick={handleCancelMfa}
            >
              {t.auth.login.mfa.backButton}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <OAuthProvidersSection
            mode="login"
            redirectTarget={redirectTarget}
            disabled={isSubmitting}
          />

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <Input
              ref={emailRef}
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              label={t.auth.login.emailLabel}
              placeholder={t.auth.login.emailPlaceholder}
              value={email}
              disabled={isSubmitting}
              required
              error={touched.email ? fieldErrors.email : undefined}
              onChange={(event) => handleEmailChange(event.target.value)}
              onBlur={handleEmailBlur}
            />

            <PasswordInput
              ref={passwordRef}
              id="login-password"
              name="password"
              autoComplete="current-password"
              label={t.auth.login.passwordLabel}
              placeholder="••••••••"
              value={password}
              disabled={isSubmitting}
              required
              showLabel={t.auth.login.showPasswordAria}
              hideLabel={t.auth.login.hidePasswordAria}
              error={touched.password ? fieldErrors.password : undefined}
              labelAction={
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {t.auth.login.forgotPasswordLink}
                </Link>
              }
              onChange={(event) => handlePasswordChange(event.target.value)}
              onBlur={handlePasswordBlur}
            />

            <div className="pt-0.5">
              <Checkbox
                id="login-remember-device"
                name="rememberDevice"
                checked={rememberDevice}
                disabled={isSubmitting}
                onChange={(event) => setRememberDevice(event.target.checked)}
                label={t.auth.login.rememberDeviceLabel}
              />
            </div>

            <TurnstileField containerRef={captchaContainerRef} />

            <div className="pt-2">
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
                  ? t.auth.login.submittingButton
                  : t.auth.login.submitButton}
              </Button>
            </div>
          </form>
        </>
      )}
    </AuthShell>
  );
}

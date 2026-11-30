import {
  type ApiRequestOptions,
  type ApiTransport,
  type AuthSessionPayload,
  type AuthSessionRevokedResponse,
  type AuthSessionsResponse,
  type AuthUser,
  type ConfirmRecoveryPhoneInput,
  type EmailSentResponse,
  type ForgotPasswordInput,
  type GetRecoveryOptionsInput,
  type LoginInput,
  type MfaBackupCodesResponse,
  type MfaConfirmInput,
  type MfaConfirmResponse,
  type MfaDisabledResponse,
  type MfaDisableInput,
  type MfaSetupResponse,
  type MfaStatusResponse,
  type MfaVerifyChallengeInput,
  type OAuthProvidersResponse,
  type RecoveryPhoneCodeSentResponse,
  type RecoveryPublicOptionsResponse,
  type RecoveryResetTokenResponse,
  type RecoveryStatusResponse,
  type RefreshSessionResponse,
  type RefreshTokenInput,
  type RegisterInput,
  type RemoveRecoveryMethodInput,
  type RequestPhoneRecoveryInput,
  type ResendVerificationInput,
  type ResetPasswordInput,
  type SetSecurityQuestionInput,
  type StartRecoveryPhoneInput,
  type VerifyEmailInput,
  type VerifyEmailResponse,
  type VerifyPhoneRecoveryInput,
  type VerifySecurityQuestionInput,
} from "@/lib/api-contracts";
import { type ApiResponse } from "@/lib/api-errors";
import { httpClient } from "@/lib/http-client";

export type AuthRequestOptions = Omit<ApiRequestOptions, "method" | "body">;

/**
 * Crea el servicio de autenticación sobre un transporte dado (cliente BFF o servidor SSR).
 */
export function createAuthService(transport: ApiTransport) {
  return {
    /** Registra una cuenta nueva; en modo BFF los tokens quedan en cookies `HttpOnly`. */
    register(
      input: RegisterInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<AuthSessionPayload>> {
      return transport.post<AuthSessionPayload>("/auth/register", input, {
        skipAuth: true,
        ...options,
      });
    },

    /** Inicia sesión con correo y contraseña y establece la sesión en cookies `HttpOnly`. */
    login(
      input: LoginInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<AuthSessionPayload>> {
      return transport.post<AuthSessionPayload>("/auth/login", input, {
        skipAuth: true,
        ...options,
      });
    },

    /** Rota los tokens de sesión usando la cookie `doly_refresh_token` o un token explícito. */
    refresh(
      input?: RefreshTokenInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RefreshSessionResponse>> {
      return transport.post<RefreshSessionResponse>(
        "/auth/refresh",
        input ?? {},
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Cierra la sesión actual e invalida su refresh token en servidor y cookies. */
    logout(
      input?: RefreshTokenInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<null>> {
      return transport.post<null>("/auth/logout", input ?? {}, options);
    },

    /** Cierra todas las sesiones activas del usuario y limpia las cookies del navegador. */
    logoutAll(options?: AuthRequestOptions): Promise<ApiResponse<null>> {
      return transport.post<null>("/auth/logout-all", undefined, options);
    },

    /** Lista las sesiones activas por dispositivo de la cuenta autenticada. */
    listSessions(
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<AuthSessionsResponse>> {
      return transport.get<AuthSessionsResponse>("/auth/sessions", options);
    },

    /** Revoca de forma remota e inmediata una sesión específica por ID. */
    revokeSession(
      sessionId: number,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<AuthSessionRevokedResponse>> {
      return transport.delete<AuthSessionRevokedResponse>(
        `/auth/sessions/${encodeURIComponent(String(sessionId))}`,
        options,
      );
    },

    /** Consulta el estado de MFA (TOTP) y los códigos de respaldo restantes. */
    getMfaStatus(
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<MfaStatusResponse>> {
      return transport.get<MfaStatusResponse>("/auth/mfa/status", options);
    },

    /** Inicia la configuración TOTP y devuelve la clave manual y la URI otpauth://. */
    setupMfa(
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<MfaSetupResponse>> {
      return transport.post<MfaSetupResponse>("/auth/mfa/setup", {}, options);
    },

    /** Confirma el primer código TOTP, activa MFA y emite códigos de respaldo. */
    confirmMfa(
      input: MfaConfirmInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<MfaConfirmResponse>> {
      return transport.post<MfaConfirmResponse>(
        "/auth/mfa/confirm",
        input,
        options,
      );
    },

    /** Completa el inicio de sesión validando el reto temporal MFA con TOTP o código de respaldo. */
    verifyMfaChallenge(
      input: MfaVerifyChallengeInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<AuthSessionPayload>> {
      return transport.post<AuthSessionPayload>("/auth/mfa/verify", input, {
        skipAuth: true,
        ...options,
      });
    },

    /** Regenera los 8 códigos de respaldo tras validar un código TOTP vigente. */
    regenerateMfaBackupCodes(
      input: MfaConfirmInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<MfaBackupCodesResponse>> {
      return transport.post<MfaBackupCodesResponse>(
        "/auth/mfa/backup-codes/regenerate",
        input,
        options,
      );
    },

    /** Desactiva MFA exigiendo verificación TOTP/respaldo y contraseña cuando aplique. */
    disableMfa(
      input: MfaDisableInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<MfaDisabledResponse>> {
      return transport.post<MfaDisabledResponse>(
        "/auth/mfa/disable",
        input,
        options,
      );
    },

    /** Obtiene el perfil público básico del usuario autenticado actual. */
    /** Devuelve el perfil público del usuario autenticado actual. */
    me(options?: AuthRequestOptions): Promise<ApiResponse<AuthUser>> {
      return transport.get<AuthUser>("/auth/me", options);
    },

    /** Confirma el correo mediante token firmado y emite cookies de sesión BFF. */
    verifyEmail(
      input: VerifyEmailInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<VerifyEmailResponse>> {
      return transport.post<VerifyEmailResponse>("/auth/verify-email", input, {
        skipAuth: true,
        ...options,
      });
    },

    /** Reenvía el enlace firmado de confirmación al correo pendiente. */
    resendVerification(
      input: ResendVerificationInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<EmailSentResponse>> {
      return transport.post<EmailSentResponse>(
        "/auth/resend-verification",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Solicita correo de restablecimiento de contraseña. */
    forgotPassword(
      input: ForgotPasswordInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<EmailSentResponse>> {
      return transport.post<EmailSentResponse>("/auth/forgot-password", input, {
        skipAuth: true,
        ...options,
      });
    },

    /** Consulta los proveedores OAuth externos configurados y habilitados en el backend. */
    getOAuthProviders(
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<OAuthProvidersResponse>> {
      return transport.get<OAuthProvidersResponse>("/auth/oauth/providers", {
        skipAuth: true,
        ...options,
      });
    },

    /** Actualiza la contraseña utilizando un token de restablecimiento válido. */
    resetPassword(
      input: ResetPasswordInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<{ passwordUpdated: boolean }>> {
      return transport.post<{ passwordUpdated: boolean }>(
        "/auth/reset-password",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Obtiene el estado actual de los canales de recuperación configurados para la cuenta. */
    getRecoveryStatus(
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryStatusResponse>> {
      return transport.get<RecoveryStatusResponse>(
        "/auth/recovery/status",
        options,
      );
    },

    /** Configura o reemplaza la pregunta secreta de recuperación de la cuenta. */
    setSecurityQuestion(
      input: SetSecurityQuestionInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryStatusResponse>> {
      return transport.post<RecoveryStatusResponse>(
        "/auth/recovery/security-question",
        input,
        options,
      );
    },

    /** Elimina la pregunta secreta de recuperación tras validar la contraseña actual. */
    removeSecurityQuestion(
      input: RemoveRecoveryMethodInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryStatusResponse>> {
      return transport.post<RecoveryStatusResponse>(
        "/auth/recovery/security-question/remove",
        input,
        options,
      );
    },

    /** Inicia la verificación de un número telefónico E.164 vía SMS o llamada telefónica. */
    startRecoveryPhoneVerification(
      input: StartRecoveryPhoneInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryPhoneCodeSentResponse>> {
      return transport.post<RecoveryPhoneCodeSentResponse>(
        "/auth/recovery/phone/start",
        input,
        options,
      );
    },

    /** Confirma el código OTP de 6 dígitos y marca el teléfono como verificado. */
    confirmRecoveryPhoneVerification(
      input: ConfirmRecoveryPhoneInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryStatusResponse>> {
      return transport.post<RecoveryStatusResponse>(
        "/auth/recovery/phone/confirm",
        input,
        options,
      );
    },

    /** Desvincula el teléfono de recuperación tras validar la contraseña actual. */
    removeRecoveryPhone(
      input: RemoveRecoveryMethodInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryStatusResponse>> {
      return transport.post<RecoveryStatusResponse>(
        "/auth/recovery/phone/remove",
        input,
        options,
      );
    },

    /** Consulta públicamente qué canales de recuperación tiene habilitados un correo. */
    getRecoveryOptions(
      input: GetRecoveryOptionsInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryPublicOptionsResponse>> {
      return transport.post<RecoveryPublicOptionsResponse>(
        "/auth/recovery/options",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Verifica la respuesta a la pregunta secreta y obtiene un token temporal de restablecimiento. */
    verifyRecoverySecurityQuestion(
      input: VerifySecurityQuestionInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryResetTokenResponse>> {
      return transport.post<RecoveryResetTokenResponse>(
        "/auth/recovery/security-question/verify",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Solicita el envío de un código OTP por SMS o llamada para restablecer la contraseña. */
    requestPhoneRecoveryCode(
      input: RequestPhoneRecoveryInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryPhoneCodeSentResponse>> {
      return transport.post<RecoveryPhoneCodeSentResponse>(
        "/auth/recovery/phone/request",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },

    /** Valida el código OTP de 6 dígitos recibido por SMS o llamada y emite el token de reset. */
    verifyPhoneRecoveryCode(
      input: VerifyPhoneRecoveryInput,
      options?: AuthRequestOptions,
    ): Promise<ApiResponse<RecoveryResetTokenResponse>> {
      return transport.post<RecoveryResetTokenResponse>(
        "/auth/recovery/phone/verify",
        input,
        {
          skipAuth: true,
          ...options,
        },
      );
    },
  };
}

/** Instancia de cliente para usar en Client Components vía proxy BFF (`/api/v1/auth/*`). */
export const authService = createAuthService(httpClient);

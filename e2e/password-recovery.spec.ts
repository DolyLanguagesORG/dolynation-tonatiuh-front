import { expect, test } from "@playwright/test";

import { attachMockBackend } from "./support/mock-api";

test.describe("Multi-channel Password Recovery (Criterio 12)", () => {
  test("configures secret question and phone OTP in /profile and completes recovery across all 4 channels", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { email: "ada@example.com", subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      recoveryValidOtp: "654321",
    });

    await page.goto("/profile");
    const recoveryCard = page.locator("#security-recovery");
    await expect(
      recoveryCard.getByText("SOLO CORREO", { exact: true }),
    ).toBeVisible();

    await recoveryCard
      .locator("#recovery-question-key")
      .selectOption("first_pet");
    await recoveryCard.locator("#recovery-question-answer").fill("Firulais");
    await recoveryCard
      .locator("#recovery-question-password")
      .fill("Password123!");
    await recoveryCard
      .getByRole("button", { name: "Guardar pregunta secreta" })
      .click();

    await expect(
      recoveryCard.getByText("Configurada", { exact: true }),
    ).toBeVisible();
    expect(mock.state.recoveryQuestionKey).toBe("first_pet");

    await recoveryCard.locator("#recovery-phone-number").fill("+525512345678");
    await recoveryCard
      .getByRole("radio", { name: "Llamada telefónica" })
      .click();
    await recoveryCard.locator("#recovery-phone-password").fill("Password123!");
    await recoveryCard
      .getByRole("button", { name: "Enviar código de verificación" })
      .click();

    await expect(recoveryCard.getByText(/654321/)).toBeVisible();
    await recoveryCard.locator("#recovery-phone-code").fill("654321");
    await recoveryCard
      .getByRole("button", { name: "Confirmar teléfono" })
      .click();

    await expect(
      recoveryCard.getByText("MULTI-CANAL ACTIVO", { exact: true }),
    ).toBeVisible();
    expect(mock.state.recoveryPhoneVerified).toBe(true);

    await mock.setSessionCookie(false);

    // Canal 1: Correo electrónico
    await page.goto("/forgot-password");
    await page.locator("#forgot-password-email").fill("ada@example.com");
    await page
      .getByRole("button", { name: "Enviar enlace de recuperación" })
      .click();
    await expect(page.getByText("CORREO ENVIADO")).toBeVisible();

    // Canal 2: Pregunta secreta -> /reset-password -> nueva contraseña
    await page.getByRole("button", { name: "Enviar a otro correo" }).click();
    await page.getByRole("radio", { name: "Pregunta secreta" }).click();
    await expect(
      page.getByText("¿Cómo se llamaba tu primera mascota?"),
    ).toBeVisible();
    await page.locator("#recovery-question-verify-answer").fill("Firulais");
    await page
      .getByRole("button", { name: "Verificar respuesta y continuar" })
      .click();

    await expect(page).toHaveURL(/\/reset-password\?token=recovery-question-reset-/);
    await page.locator("#reset-password-new").fill("NewStrongPass123!");
    await page.locator("#reset-password-confirm").fill("NewStrongPass123!");
    await page
      .getByRole("button", { name: "Guardar nueva contraseña" })
      .click();
    await expect(page.getByText("CONTRASEÑA ACTUALIZADA")).toBeVisible();

    // Canal 3: SMS
    await page.goto("/forgot-password");
    await page.locator("#forgot-password-email").fill("ada@example.com");
    await page.getByRole("radio", { name: "SMS" }).click();
    await page
      .getByRole("button", { name: "Enviar código de 6 dígitos" })
      .click();
    await expect(page.getByText(/654321/)).toBeVisible();
    await page.locator("#recovery-phone-verify-code").fill("654321");
    await page
      .getByRole("button", { name: "Validar código y continuar" })
      .click();
    await expect(page).toHaveURL(/\/reset-password\?token=recovery-phone-reset-/);

    // Canal 4: Llamada telefónica
    await page.goto("/forgot-password");
    await page.locator("#forgot-password-email").fill("ada@example.com");
    await page.getByRole("radio", { name: "Llamada" }).click();
    await page
      .getByRole("button", { name: "Enviar código de 6 dígitos" })
      .click();
    await expect(page.getByText(/654321/)).toBeVisible();
    await page.locator("#recovery-phone-verify-code").fill("654321");
    await page
      .getByRole("button", { name: "Validar código y continuar" })
      .click();
    await expect(page).toHaveURL(/\/reset-password\?token=recovery-phone-reset-/);
  });

  test("hides password recovery card and MFA password prompt for OAuth-only accounts in /profile", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { email: "oauth@example.com", subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialRecoveryHasLocalPassword: false,
      initialMfaEnabled: true,
      initialMfaValidCode: "123456",
    });

    await page.goto("/profile");

    await expect(page.locator("#security-recovery")).toHaveCount(0);

    const mfaCard = page.locator("#security-mfa");
    await expect(mfaCard.getByText("ACTIVA", { exact: true })).toBeVisible();
    await mfaCard.getByRole("button", { name: "Desactivar MFA" }).click();

    await expect(mfaCard.locator("#mfa-disable-password")).toHaveCount(0);
    await mfaCard.locator("#mfa-disable-code").fill("123456");
    await mfaCard
      .getByRole("button", { name: "Confirmar desactivación" })
      .click();

    await expect(mfaCard.getByText("DESACTIVADA", { exact: true })).toBeVisible();
    expect(mock.state.mfaEnabled).toBe(false);
  });
});

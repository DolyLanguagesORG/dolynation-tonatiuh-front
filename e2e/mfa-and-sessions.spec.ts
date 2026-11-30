import { expect, test } from "@playwright/test";

import { attachMockBackend } from "./support/mock-api";

test.describe("MFA (TOTP + backup codes) & Per-Device Sessions", () => {
  test("completes MFA setup (QR + secret), shows 8 backup codes, regenerates, and disables", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialMfaEnabled: false,
      initialMfaValidCode: "123456",
    });

    await page.goto("/profile");

    const mfaSection = page.locator("#security-mfa");
    await expect(mfaSection.getByText("DESACTIVADA", { exact: true })).toBeVisible();

    await mfaSection.getByRole("button", { name: "Configurar MFA" }).click();

    await expect(
      mfaSection.getByRole("img", { name: /Código QR/i }),
    ).toBeVisible();
    await expect(
      mfaSection.getByText("JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP"),
    ).toBeVisible();

    await mfaSection.locator("#mfa-confirm-code").fill("123456");
    await mfaSection
      .getByRole("button", { name: "Confirmar y activar" })
      .click();

    await expect(mfaSection.getByText("ACTIVA", { exact: true })).toBeVisible();
    const codesList = mfaSection.getByTestId("mfa-backup-codes-list");
    await expect(codesList).toBeVisible();
    await expect(codesList.locator("code")).toHaveCount(8);
    expect(mock.state.mfaEnabled).toBe(true);

    // Regenerate backup codes
    await mfaSection
      .getByRole("button", { name: "Regenerar códigos de respaldo" })
      .click();
    await mfaSection.locator("#mfa-regenerate-code").fill("123456");
    await mfaSection
      .getByRole("button", { name: "Generar 8 códigos nuevos" })
      .click();

    await expect(mfaSection.getByText("RGEN-1111")).toBeVisible();

    // Disable MFA
    await mfaSection.getByRole("button", { name: "Desactivar MFA" }).click();
    await mfaSection.locator("#mfa-disable-password").fill("Password123!");
    await mfaSection.locator("#mfa-disable-code").fill("123456");
    await mfaSection
      .getByRole("button", { name: "Confirmar desactivación" })
      .click();

    await expect(mfaSection.getByText("DESACTIVADA", { exact: true })).toBeVisible();
    expect(mock.state.mfaEnabled).toBe(false);
  });

  test("enforces 2FA challenge step on login and accepts single-use backup code", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: false,
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialMfaEnabled: true,
      initialMfaValidCode: "654321",
      initialMfaBackupCodes: ["BKUP-9999", "BKUP-8888"],
    });
    mock.state.user = {
      id: 101,
      email: "mfa-student@example.com",
      fullName: "MFA Student",
      role: "student",
      subscriptionTier: "dolly_pro",
      currentStreak: 3,
      lastStreakDate: "2026-11-13",
      emailVerifiedAt: "2026-11-13T00:00:00.000Z",
      mfaEnabled: true,
      locale: "es",
      createdAt: "2026-11-01T00:00:00.000Z",
    };

    await page.goto("/login");
    await page.locator("#login-email").fill("mfa-student@example.com");
    await page.locator("#login-password").fill("StrongPass123!");
    await page
      .getByRole("button", { name: "Iniciar sesión en DolyNation" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Verificación en dos pasos" }),
    ).toBeVisible();
    expect(mock.state.sessionActive).toBe(false);

    // Wrong code renders localized friendly message without internal code string
    await page.locator("#login-mfa-code").fill("000000");
    await page.getByRole("button", { name: "Verificar y continuar" }).click();
    await expect(
      page.getByRole("alert").getByText(/El código de verificación no es válido/i),
    ).toBeVisible();
    await expect(page.getByText("AUTH_MFA_INVALID_CODE")).toHaveCount(0);

    // Single-use backup code authenticates cleanly
    await page.locator("#login-mfa-code").fill("BKUP-9999");
    await page.getByRole("button", { name: "Verificar y continuar" }).click();

    await expect(page).toHaveURL(/\/$/);
    expect(mock.state.sessionActive).toBe(true);
    expect(mock.state.mfaBackupCodes).toEqual(["BKUP-8888"]);
  });

  test("lists active sessions, revokes remote device, and revokes all devices", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialSessions: [
        {
          id: 11,
          deviceLabel: "Chrome en Linux",
          ipAddress: "127.0.0.1",
          userAgent: "Chrome/126",
          createdAt: "2026-11-28T10:00:00.000Z",
          lastUsedAt: "2026-11-30T08:00:00.000Z",
          expiresAt: "2026-12-30T10:00:00.000Z",
          isCurrent: true,
        },
        {
          id: 22,
          deviceLabel: "Safari en iPhone",
          ipAddress: "203.0.113.42",
          userAgent: "Safari/Mobile",
          createdAt: "2026-11-27T10:00:00.000Z",
          lastUsedAt: "2026-11-29T18:00:00.000Z",
          expiresAt: "2026-12-27T10:00:00.000Z",
          isCurrent: false,
        },
      ],
    });

    await page.goto("/profile");

    const sessionsCard = page.locator("#active-sessions");
    const currentItem = sessionsCard.getByTestId("session-item-11");
    const remoteItem = sessionsCard.getByTestId("session-item-22");

    await expect(currentItem).toBeVisible();
    await expect(currentItem.getByText("Sesión actual")).toBeVisible();
    await expect(remoteItem).toBeVisible();

    // Revoking remote device removes it while keeping user on /profile
    await remoteItem.getByRole("button", { name: "Revocar acceso" }).click();
    await expect(remoteItem).toHaveCount(0);
    await expect(page).toHaveURL(/\/profile/);
    expect(mock.state.sessionActive).toBe(true);
    expect(mock.state.sessions.map((s) => s.id)).toEqual([11]);

    // Logout all from active-sessions card terminates session and redirects to /login
    await sessionsCard
      .getByRole("button", { name: "Cerrar todos los dispositivos" })
      .click();
    await expect(page).toHaveURL(/\/login/);
    expect(mock.state.sessionActive).toBe(false);
  });
});

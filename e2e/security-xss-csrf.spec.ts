import { expect, test } from "@playwright/test";

import { attachMockBackend } from "./support/mock-api";

const XSS_FULL_NAME = "<script>window.__xssExecuted=true</script>";
const XSS_DEVICE_LABEL = '<img src=x onerror="window.__xssExecuted=true">';
const XSS_READING_TITLE = '<svg onload="window.__xssExecuted=true">';

test.describe("Security Hardening: BFF CSRF & Reflected/Stored XSS", () => {
  test("rejects cross-origin, null-origin, foreign-referer, and cookie-only mutations at the live BFF /api/v1 proxy", async ({
    request,
  }) => {
    const crossOriginPost = await request.post("/api/v1/user/profile", {
      headers: {
        origin: "https://attacker.example",
        cookie: "doly_access_token=dummy",
        "content-type": "application/json",
      },
      data: { fullName: "Attacker" },
    });
    expect(crossOriginPost.status()).toBe(403);
    expect(
      ((await crossOriginPost.json()) as { error?: { code?: string } }).error
        ?.code,
    ).toBe("RESOURCE_FORBIDDEN");

    const nullOriginDelete = await request.delete("/api/v1/auth/sessions/1", {
      headers: {
        origin: "null",
      },
    });
    expect(nullOriginDelete.status()).toBe(403);
    expect(
      ((await nullOriginDelete.json()) as { error?: { code?: string } }).error
        ?.code,
    ).toBe("RESOURCE_FORBIDDEN");

    const foreignRefererPatch = await request.patch("/api/v1/user/profile", {
      headers: {
        referer: "https://attacker.example/exploit",
        "content-type": "application/json",
      },
      data: { fullName: "CSRF Referer" },
    });
    expect(foreignRefererPatch.status()).toBe(403);
    expect(
      ((await foreignRefererPatch.json()) as { error?: { code?: string } })
        .error?.code,
    ).toBe("RESOURCE_FORBIDDEN");

    const cookieOnlyLogoutAll = await request.post("/api/v1/auth/logout-all", {
      headers: {
        cookie: "doly_access_token=dummy",
      },
    });
    expect(cookieOnlyLogoutAll.status()).toBe(403);
    expect(
      ((await cookieOnlyLogoutAll.json()) as { error?: { code?: string } })
        .error?.code,
    ).toBe("RESOURCE_FORBIDDEN");
  });

  test("renders stored XSS payloads as escaped text on /profile and / without executing scripts or triggering dialogs", async ({
    page,
    context,
    baseURL,
  }) => {
    const dialogs: string[] = [];
    const pageErrors: string[] = [];
    page.on("dialog", async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: {
        fullName: XSS_FULL_NAME,
        subscriptionTier: "dolly_pro",
      },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialSessions: [
        {
          id: 77,
          deviceLabel: XSS_DEVICE_LABEL,
          ipAddress: "127.0.0.1",
          userAgent: "Chrome/131",
          createdAt: "2026-11-28T10:00:00.000Z",
          lastUsedAt: "2026-11-30T08:00:00.000Z",
          expiresAt: "2026-12-30T10:00:00.000Z",
          isCurrent: true,
        },
      ],
      initialReadings: [
        {
          id: 901,
          userId: 101,
          title: XSS_READING_TITLE,
          description: "XSS resistance test description",
          content: "Safe educational paragraph content.",
          category: "technology",
          difficulty: "medium",
          language: "en",
          wordCount: 180,
          status: "pending",
          score: null,
          feedback: null,
          userResponse: null,
          passed: null,
          createdAt: "2026-11-30T07:00:00.000Z",
          updatedAt: null,
          deletedAt: null,
        },
      ],
    });

    await page.goto("/profile");
    await expect(page.getByText(XSS_FULL_NAME).first()).toBeVisible();
    await expect(
      page.locator("#active-sessions").getByText(XSS_DEVICE_LABEL),
    ).toBeVisible();

    const scriptPayloadsInDom = await page.evaluate(() =>
      Array.from(document.querySelectorAll("script")).some((el) =>
        (el.textContent ?? "").includes("__xssExecuted"),
      ),
    );
    expect(scriptPayloadsInDom).toBe(false);
    expect(
      await page.evaluate(() =>
        Boolean((window as unknown as Record<string, unknown>).__xssExecuted),
      ),
    ).toBe(false);

    await page.goto("/");
    await expect(page.getByText(XSS_READING_TITLE).first()).toBeVisible();

    expect(
      await page.evaluate(() =>
        Boolean((window as unknown as Record<string, unknown>).__xssExecuted),
      ),
    ).toBe(false);
    expect(dialogs).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

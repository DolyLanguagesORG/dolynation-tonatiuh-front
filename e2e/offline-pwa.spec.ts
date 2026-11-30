import { expect, test } from "@playwright/test";

import { attachMockBackend } from "./support/mock-api";

/**
 * El modo offline **de verdad**: contra el build de produccion, con el
 * service worker registrado.
 *
 * Cubre:
 *   1. Arranque sin red (recarga + nueva ventana PWA), cola de evaluación y
 *      notificación global con enlace al resultado cuando vuelve la red.
 *   2. Consulta sin conexión de una lectura ya evaluada (`/readings/[id]/result`).
 *   3. Cola offline de consulta de palabra con IA, sincronización al volver la
 *      red, notificación y guardado en el glosario personal (`/glossary`).
 */

const LECTURA = {
  id: 4242,
  userId: 1,
  title: "The lighthouse keepers",
  description: "A story about the sea",
  content:
    "The keepers climbed the stairs every evening. The light turned slowly above the water, and the ships that passed could see the coast.",
  category: "technology",
  difficulty: "easy",
  language: "en",
  wordCount: 24,
  status: "pending",
  score: null,
  feedback: null,
  userResponse: null,
  passed: null,
  isSaved: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: null,
  deletedAt: null,
} as const;

const LECTURA_COMPLETADA = {
  id: 5151,
  userId: 1,
  title: "Solar Microgrids in Coastal Towns",
  description: "Energy resilience along the shore",
  content:
    "Coastal engineers install solar microgrids so hospitals keep power when storms disconnect the regional grid.",
  category: "science",
  difficulty: "medium",
  language: "en",
  wordCount: 16,
  status: "completed",
  score: 92,
  feedback: "Excelente análisis sobre resiliencia energética.",
  userResponse:
    "Coastal engineers build solar microgrids to keep hospitals powered during severe coastal storms.",
  passed: true,
  isSaved: false,
  createdAt: "2026-01-02T00:00:00.000Z",
  updatedAt: "2026-01-02T00:15:00.000Z",
  deletedAt: null,
} as const;

/** Espera a que el service worker controle la página y haya guardado la ruta en caché. */
async function esperarServiceWorker(page: import("@playwright/test").Page) {
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          if (!("serviceWorker" in navigator) || !("caches" in window)) {
            return false;
          }
          const registro = await navigator.serviceWorker.getRegistration();
          if (!registro?.active || !navigator.serviceWorker.controller) {
            return false;
          }
          const cache = await caches.open("doly-pages");
          const match = await cache.match(window.location.href);
          return Boolean(match);
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
}

async function setOfflineMode(
  context: import("@playwright/test").BrowserContext,
  mock: Awaited<ReturnType<typeof attachMockBackend>>,
  offline: boolean,
) {
  mock.state.offline = offline;
  await context.setOffline(offline);
}

test.describe("La PWA sin conexion (build de produccion)", () => {
  test("la app arranca sin servidor, evalua al reconectar y notifica el resultado", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialReadings: [LECTURA as never],
    });

    // ── 1. Con red: la lectura se guarda en el dispositivo ────────────────
    await page.goto(`/readings/${LECTURA.id}`);
    await expect(
      page.getByText(LECTURA.title, { exact: false }).first(),
    ).toBeVisible();

    await esperarServiceWorker(page);

    const guardada = await page.evaluate(async (id) => {
      const db = await new Promise<IDBDatabase | null>((resolve) => {
        const req = indexedDB.open("doly-offline");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction("readings", "readonly");
        const req = tx.objectStore("readings").get(id);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      });
    }, LECTURA.id);

    expect(
      guardada,
      "la lectura deberia estar guardada en el dispositivo",
    ).not.toBeNull();

    // ── 2. SIN RED: la app arranca (recarga y nueva ventana PWA) ─────────
    await setOfflineMode(context, mock, true);

    await page.reload();

    await expect(
      page.getByText(LECTURA.title, { exact: false }).first(),
    ).toBeVisible({ timeout: 20_000 });

    const freshPwaPage = await context.newPage();
    await freshPwaPage.goto(`/readings/${LECTURA.id}`);
    await expect(
      freshPwaPage.getByText(LECTURA.title, { exact: false }).first(),
    ).toBeVisible({ timeout: 20_000 });
    await freshPwaPage.close();

    // ── 3. SIN RED: la respuesta se encola ───────────────────────────────
    const encolada = await page.evaluate(async (userId) => {
      const db = await new Promise<IDBDatabase | null>((resolve) => {
        const req = indexedDB.open("doly-offline");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (!db) return false;
      await new Promise<void>((resolve) => {
        const tx = db.transaction("outbox", "readwrite");
        tx.objectStore("outbox").put({
          id: "op-offline-1",
          seq: 1,
          type: "evaluate",
          readingId: 4242,
          userId,
          payload: { userResponse: "A reply written while offline." },
          createdAt: new Date().toISOString(),
          attempts: 0,
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      return true;
    }, mock.state.user?.id ?? 101);

    expect(encolada).toBe(true);

    // ── 4. Vuelve la red: sube la evaluación y aparece el toast con link ─
    await setOfflineMode(context, mock, false);
    await page.evaluate(() => {
      window.dispatchEvent(new Event("online"));
    });

    await expect
      .poll(
        () =>
          mock.state.readings.filter(
            (r) => r.userResponse !== null && r.userResponse !== undefined,
          ).length,
        { timeout: 30_000 },
      )
      .toBeGreaterThan(0);

    await expect(
      page.getByText("Lectura evaluada", { exact: false }),
    ).toBeVisible({ timeout: 15_000 });
    const verResultadoLink = page.getByRole("link", {
      name: /Ver resultado/i,
    });
    await expect(verResultadoLink).toHaveAttribute(
      "href",
      `/readings/${LECTURA.id}/result`,
    );
  });

  test("permite abrir el feedback y resultado de una lectura contestada sin conexion", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["science", "technology", "history"],
      initialReadings: [LECTURA_COMPLETADA as never],
    });

    await page.goto(`/readings/${LECTURA_COMPLETADA.id}`);
    await expect(
      page.getByText(LECTURA_COMPLETADA.title, { exact: false }).first(),
    ).toBeVisible();
    await esperarServiceWorker(page);

    await page
      .getByRole("button", {
        name: /Save to read offline|Saved on this device/i,
      })
      .click();
    await expect(
      page.getByRole("button", { name: /Saved on this device/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect
      .poll(
        async () =>
          page.evaluate(async (resultPath) => {
            const cache = await caches.open("doly-pages");
            const match = await cache.match(resultPath, { ignoreVary: true });
            return Boolean(match);
          }, `/readings/${LECTURA_COMPLETADA.id}/result`),
        { timeout: 15_000 },
      )
      .toBe(true);

    await setOfflineMode(context, mock, true);

    await page.goto(`/readings/${LECTURA_COMPLETADA.id}/result`);
    await expect(
      page.getByText(LECTURA_COMPLETADA.feedback, { exact: false }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("92", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("OFFLINE", { exact: true }).first()).toBeVisible();
  });

  test("encola consultas de palabras sin conexion y permite revisarlas y guardarlas en el glosario al reconectar", async ({
    page,
    context,
    baseURL,
  }) => {
    const mock = await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialReadings: [LECTURA as never],
    });

    // Descargar copia local del glosario y de la lectura mientras hay red.
    await page.goto("/glossary");
    await expect(
      page.getByRole("button", { name: /Descargar para leer sin conexión/i }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Descargar para leer sin conexión/i })
      .click();
    await expect(
      page.getByRole("button", { name: /Guardado en este dispositivo/i }),
    ).toBeVisible({ timeout: 15_000 });

    await page.goto(`/readings/${LECTURA.id}`);
    await expect(
      page.getByText(LECTURA.title, { exact: false }).first(),
    ).toBeVisible();
    await esperarServiceWorker(page);
    await page
      .getByRole("button", {
        name: /Save to read offline|Saved on this device/i,
      })
      .click();
    await expect(
      page.getByRole("button", { name: /Saved on this device/i }),
    ).toBeVisible({ timeout: 15_000 });

    // Desconectar y seleccionar una palabra en la lectura.
    await setOfflineMode(context, mock, true);
    await page
      .locator("article span[data-token-index]", { hasText: /^coast/i })
      .first()
      .click();
    const explainButton = page.getByRole("button", {
      name: /Ask help \/ Explain/i,
    });
    await expect(explainButton).toBeVisible();
    await explainButton.click();

    await expect(
      page.getByText("Lookup queued offline", { exact: false }),
    ).toBeVisible({ timeout: 15_000 });

    // Volver online y verificar sincronización, notificación y guardado en /glossary.
    await setOfflineMode(context, mock, false);
    await page.evaluate(() => {
      window.dispatchEvent(new Event("online"));
    });

    await expect
      .poll(() => mock.state.explanations.length, { timeout: 30_000 })
      .toBeGreaterThan(0);

    const reviewLink = page.getByRole("link", {
      name: /Revisar y guardar/i,
    });
    await expect(reviewLink).toBeVisible({ timeout: 15_000 });
    await reviewLink.click();

    await expect(
      page.getByRole("heading", { name: /coast/i }),
    ).toBeVisible({ timeout: 15_000 });

    await page
      .getByRole("button", { name: /Save to glossary/i })
      .first()
      .click();
    await expect
      .poll(() => mock.state.explanations[0]?.isSaved ?? false, {
        timeout: 15_000,
      })
      .toBe(true);
  });

  test("muestra el boton Instalar app en el sidebar con guia de respaldo e instalacion nativa", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachMockBackend(page, context, baseURL!, {
      initialAuthenticated: true,
      initialUser: { subscriptionTier: "dolly_pro" },
      initialSelectedLanguages: ["en"],
      initialSelectedCategories: ["technology", "history", "education"],
      initialReadings: [LECTURA as never],
    });

    await page.goto("/");
    const installButton = page.getByTestId("sidebar-install-app");
    await expect(installButton).toBeVisible({ timeout: 15_000 });
    await expect(installButton).toHaveText(/Instalar app/i);

    // 1. Sin beforeinstallprompt: abre la guía manual y se cierra limpiamente.
    await installButton.click();
    const guideDialog = page.getByTestId("pwa-install-dialog");
    await expect(guideDialog).toBeVisible();
    await expect(guideDialog).toContainText(/Instalar DolyNation/i);
    await guideDialog.getByRole("button", { name: /Entendido/i }).click();
    await expect(guideDialog).toHaveCount(0);

    // 2. Con beforeinstallprompt: dispara prompt() nativo y al instalarse se oculta.
    await page.evaluate(() => {
      const w = window as unknown as { __pwaPromptCalls?: number };
      w.__pwaPromptCalls = 0;
      const evt = new Event("beforeinstallprompt", {
        cancelable: true,
      }) as Event & {
        platforms: string[];
        userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
        prompt: () => Promise<void>;
      };
      evt.platforms = ["web"];
      evt.userChoice = Promise.resolve({ outcome: "accepted", platform: "web" });
      evt.prompt = async () => {
        w.__pwaPromptCalls = (w.__pwaPromptCalls ?? 0) + 1;
      };
      window.dispatchEvent(evt);
    });

    await installButton.click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __pwaPromptCalls?: number })
              .__pwaPromptCalls ?? 0,
        ),
      )
      .toBe(1);

    await page.evaluate(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });

    await expect(installButton).toHaveCount(0);
    await expect(
      page.getByText("DolyNation se instaló en tu dispositivo.", {
        exact: false,
      }),
    ).toBeVisible();
  });
});

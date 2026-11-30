import { expect, type Page, test } from "@playwright/test";

import { attachMockBackend, type MockReading } from "./support/mock-api";

const MOCK_READING: MockReading = {
  id: 501,
  userId: 1,
  title: "Cloud Systems for Everyone",
  description: "A short story about distributed systems.",
  content: "The cluster woke up before the city did. ".repeat(40),
  category: "technology",
  difficulty: "easy",
  language: "en",
  wordCount: 320,
  status: "pending",
  score: null,
  feedback: null,
  userResponse: null,
  passed: null,
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: null,
  deletedAt: null,
};

interface ReadyAccountOptions {
  /** Si el navegador se comporta como alguien que ya vio los recorridos. */
  initialTourSeen?: boolean;
}

async function attachReadyAccount(
  page: Parameters<typeof attachMockBackend>[0],
  context: Parameters<typeof attachMockBackend>[1],
  baseURL: string,
  options: ReadyAccountOptions = {},
) {
  return attachMockBackend(page, context, baseURL, {
    initialAuthenticated: true,
    initialUser: { subscriptionTier: "dolly_pro" },
    initialSelectedLanguages: ["en"],
    initialSelectedCategories: ["technology", "history", "education"],
    initialReadings: [MOCK_READING],
    initialTourSeen: options.initialTourSeen ?? true,
  });
}

/**
 * Cierra el modal de bienvenida, si esta.
 *
 * Solo sale en el inicio (es el momento de entrar en la app) y solo la
 * primera vez: si el recorrido de bienvenida ya se hizo, no aparece.
 */
async function skipWelcome(page: Page) {
  if (new URL(page.url()).pathname !== "/") return;
  const welcome = page.getByRole("dialog", {
    name: "Te enseñamos cómo funciona la app",
  });
  await welcome.waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
  if (!(await welcome.isVisible().catch(() => false))) return;
  await page.getByRole("button", { name: "Ahora no" }).click();
  await expect(welcome).toHaveCount(0);
}

test.describe("Recorridos guiados de la app (el tour)", () => {
  test("la primera vez ofrece el recorrido de bienvenida y lo recuerda", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!, {
      initialTourSeen: false,
    });

    await page.goto("/");

    // Lo primero que aparece es el modal que ofrece el tutorial.
    const welcome = page.getByRole("dialog", {
      name: "Te enseñamos cómo funciona la app",
    });
    await expect(welcome).toBeVisible();

    await page.getByRole("button", { name: "Ver el recorrido" }).click();

    // El recorrido arranca en el primer paso.
    const popover = page.getByTestId("tour-popover");
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("Te enseñamos cómo funciona");

    // Se avanza hasta el final.
    for (let paso = 0; paso < 12; paso += 1) {
      const next = page.getByTestId("tour-next");
      if ((await next.count()) === 0) break;
      await next.click();
      await page.waitForTimeout(120);
    }

    await expect(page.getByTestId("tour-popover")).toHaveCount(0);

    // Y se recuerda: al recargar no vuelve a ofrecerlo.
    await page.reload();
    await expect(
      page.getByRole("dialog", { name: "Te enseñamos cómo funciona la app" }),
    ).toHaveCount(0);
  });

  test("cada pantalla ensena su recorrido la primera vez que llegas", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!, {
      initialTourSeen: false,
    });

    // La lista de lecturas: la primera vez, se ensena sola.
    await page.goto("/readings");
    const popover = page.getByTestId("tour-popover");
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("Tus lecturas");

    // Se salta.
    await page.getByRole("button", { name: "Saltar" }).click();
    await expect(page.getByTestId("tour-popover")).toHaveCount(0);

    // Y no vuelve a salir.
    await page.reload();
    await expect(page.getByTestId("tour-popover")).toHaveCount(0);
  });

  test("los recorridos de seccion no se pisan entre si", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!, {
      initialTourSeen: false,
    });

    // El perfil: su propio recorrido.
    await page.goto("/profile");
    await expect(page.getByTestId("tour-popover")).toContainText(
      "Tu expediente",
    );
    await page.getByRole("button", { name: "Saltar" }).click();
    await expect(page.getByTestId("tour-popover")).toHaveCount(0);

    // Y al ir a otra pantalla, el de esa otra (no el del perfil).
    await page.goto("/glossary");
    await expect(page.getByTestId("tour-popover")).toContainText(
      "Lo que llevas",
    );
  });

  test("el boton flotante esta en todas las pantallas, incluso en la lectura", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");
    await skipWelcome(page);
    await expect(page.getByTestId("tour-help-button")).toBeVisible();

    // La pantalla de lectura no tiene cabecera: el boton sigue ahi.
    await page.goto("/readings/501");
    await expect(page.getByTestId("tour-help-button")).toBeVisible();
  });

  test("el boton flotante abre el recorrido de la pantalla en la que estas", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/profile");
    await skipWelcome(page);

    await page.getByTestId("tour-help-button").click();

    // En el perfil, el boton abre el recorrido DEL PERFIL (no el hub).
    const popover = page.getByTestId("tour-popover");
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("Tu expediente");
    await expect(page.getByTestId("tour-spotlight")).toBeVisible();
  });

  test("la entrada Ayuda del menu es la unica que trae todos los recorridos", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");
    await skipWelcome(page);

    await page.getByTestId("tour-hub-link").click();

    const hub = page.getByRole("dialog", { name: "Ayuda y tutoriales" });
    await expect(hub).toBeVisible();
    await expect(hub).toContainText("Primeros pasos");
    await expect(hub).toContainText("Crear una lectura");
    await expect(hub).toContainText("Mis lecturas");
    await expect(hub).toContainText("Leer y evaluar");
    await expect(hub).toContainText("Tu perfil y tu plan");
    await expect(hub).toContainText("Tu glosario");
  });

  test("el hub arranca el recorrido que se elige y este se ancla a la pantalla", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");
    await skipWelcome(page);

    await page.getByTestId("tour-hub-link").click();
    const hub = page.getByRole("dialog", { name: "Ayuda y tutoriales" });
    await expect(hub).toBeVisible();

    // Se elige POR TITULO: anadir un recorrido no debe romper la prueba.
    await hub
      .locator("li")
      .filter({ hasText: "Tu perfil y tu plan" })
      .getByRole("button", { name: "Empezar" })
      .click();

    const popover = page.getByTestId("tour-popover");
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("Tu expediente");

    // El paso se ancla a un elemento real de la pantalla (no sale centrado).
    await expect(page.getByTestId("tour-spotlight")).toBeVisible();
  });

  test("el Escape cierra el recorrido sin terminarlo", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");
    await skipWelcome(page);

    await page.getByTestId("tour-help-button").click();
    await expect(page.getByTestId("tour-popover")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByTestId("tour-popover")).toHaveCount(0);
  });
});

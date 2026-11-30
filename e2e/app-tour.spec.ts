import { expect, test } from "@playwright/test";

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

async function attachReadyAccount(
  page: Parameters<typeof attachMockBackend>[0],
  context: Parameters<typeof attachMockBackend>[1],
  baseURL: string,
) {
  return attachMockBackend(page, context, baseURL, {
    initialAuthenticated: true,
    initialUser: { subscriptionTier: "dolly_pro" },
    initialSelectedLanguages: ["en"],
    initialSelectedCategories: ["technology", "history", "education"],
    initialReadings: [MOCK_READING],
    // El recorrido de bienvenida no se ha hecho: es lo que se prueba.
    initialTourSeen: false,
  });
}

test.describe("Recorridos guiados de la app (el tour)", () => {
  test("la primera vez ofrece el recorrido de bienvenida y lo recuerda", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");

    // Lo primero que aparece es el modal que ofrece el tutorial.
    const welcome = page.getByRole("dialog", {
      name: "Te enseñamos cómo funciona la app",
    });
    await expect(welcome).toBeVisible();
    await expect(welcome).toContainText("Te enseñamos cómo funciona la app");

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

  test("el botón de ayuda abre el hub con todos los recorridos", async ({
    page,
    context,
    baseURL,
  }) => {
    await attachReadyAccount(page, context, baseURL!);

    await page.goto("/");

    // El modal de bienvenida sale siempre la primera vez: se salta.
    await page
      .getByRole("dialog", { name: "Te enseñamos cómo funciona la app" })
      .waitFor();
    await page.getByRole("button", { name: "Ahora no" }).click();

    await page.getByTestId("tour-help-button").click();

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

    // El modal de bienvenida sale en el inicio; en el perfil no.
    await page.goto("/");
    await page
      .getByRole("dialog", { name: "Te enseñamos cómo funciona la app" })
      .waitFor();
    await page.getByRole("button", { name: "Ahora no" }).click();

    await page.goto("/profile");

    await page.getByTestId("tour-help-button").click();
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

    await page
      .getByRole("dialog", { name: "Te enseñamos cómo funciona la app" })
      .waitFor();
    await page.getByRole("button", { name: "Ahora no" }).click();

    await page.getByTestId("tour-help-button").click();
    await page
      .getByRole("dialog", { name: "Ayuda y tutoriales" })
      .getByRole("button", { name: "Empezar" })
      .first()
      .click();

    await expect(page.getByTestId("tour-popover")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByTestId("tour-popover")).toHaveCount(0);
  });
});

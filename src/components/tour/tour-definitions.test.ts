import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { describe, expect, it } from "@jest/globals";

import { buildTourDefinitions } from "@/components/tour/tour-definitions";
import {
  EMPTY_TOUR_RUN_CONTEXT,
  TOUR_IDS,
  type TourRunContext,
} from "@/components/tour/tour-types";
import { getDictionary } from "@/i18n";

const SRC_DIR = resolve(process.cwd(), "src");
/** La carpeta del motor: ahí viven los selectores, no los anclajes reales. */
const TOUR_DIR = resolve(SRC_DIR, "components", "tour");

/** Todos los ficheros de código del frontend (los que pueden tener un ancla). */
function collectSourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === ".next") continue;
    const fullPath = join(directory, entry);
    if (statSync(fullPath).isDirectory()) {
      // El motor del tour contiene los selectores en texto plano (los
      // recorre, no los usa): si se escanea, el test se auto-satisfaría.
      if (resolve(fullPath) === TOUR_DIR) continue;
      files.push(...collectSourceFiles(fullPath));
      continue;
    }
    if (/\.(tsx|ts)$/.test(entry)) files.push(fullPath);
  }
  return files;
}

/** Los `data-tour` y los `id` que hay en el código. */
function collectAnchors(): { dataTour: Set<string>; ids: Set<string> } {
  const dataTour = new Set<string>();
  const ids = new Set<string>();

  for (const file of collectSourceFiles(SRC_DIR)) {
    const content = readFileSync(file, "utf8");
    for (const match of content.matchAll(/data-tour="([^"]+)"/g)) {
      dataTour.add(match[1]);
    }
    for (const match of content.matchAll(/\sid="([^"]+)"/g)) {
      ids.add(match[1]);
    }
  }

  return { dataTour, ids };
}

const dictionary = getDictionary("es");
const tours = buildTourDefinitions(dictionary);

describe("tour-definitions", () => {
  it("hay un recorrido por cada id declarado", () => {
    expect(tours.map((tour) => tour.id).sort()).toEqual(
      [...TOUR_IDS].sort(),
    );
  });

  it("cada recorrido tiene título, resumen, ruta y versión", () => {
    for (const tour of tours) {
      expect(tour.title.trim().length).toBeGreaterThan(0);
      expect(tour.summary.trim().length).toBeGreaterThan(0);
      expect(tour.route.startsWith("/")).toBe(true);
      expect(tour.version).toBeGreaterThan(0);
    }
  });

  it("cada recorrido tiene al menos dos pasos", () => {
    for (const tour of tours) {
      expect(tour.steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("los pasos de un recorrido tienen identificadores únicos", () => {
    for (const tour of tours) {
      const ids = tour.steps.map((step) => step.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("cada paso dice algo (título y cuerpo)", () => {
    for (const tour of tours) {
      for (const step of tour.steps) {
        expect(step.title.trim().length).toBeGreaterThan(0);
        // El cuerpo puede ser una función del estado real del usuario: se
        // comprueba con el contexto más adverso (sin nada hecho).
        const body =
          typeof step.body === "function"
            ? step.body(EMPTY_TOUR_RUN_CONTEXT)
            : step.body;
        expect(body.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("el cuerpo de cada paso dice algo también con el estado lleno", () => {
    const lleno: TourRunContext = {
      hasReadings: true,
      readingsCount: 3,
      glossaryCount: 7,
      isOnboardingComplete: true,
      isReadingEvaluated: false,
    };
    for (const tour of tours) {
      for (const step of tour.steps) {
        const body =
          typeof step.body === "function" ? step.body(lleno) : step.body;
        expect(body.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("solo el primer paso del recorrido de bienvenida va sin ancla", () => {
    const basics = tours.find((tour) => tour.id === "basics");
    expect(basics).toBeDefined();
    const withoutTarget = basics?.steps.filter((step) => !step.target) ?? [];
    expect(withoutTarget).toHaveLength(1);
    expect(withoutTarget[0]?.id).toBe("welcome");
  });

  it("todas las anclas que usan los recorridos existen en el código", () => {
    const { dataTour, ids } = collectAnchors();
    const missing: string[] = [];

    for (const tour of tours) {
      for (const step of tour.steps) {
        if (!step.target) continue;

        const dataTourMatch = step.target.match(
          /^\[data-tour="([^"]+)"\]$/,
        );
        if (dataTourMatch) {
          if (!dataTour.has(dataTourMatch[1])) {
            missing.push(`${tour.id}/${step.id}: ${step.target}`);
          }
          continue;
        }

        const idMatch = step.target.match(/^#([A-Za-z0-9_-]+)$/);
        if (idMatch) {
          if (!ids.has(idMatch[1])) {
            missing.push(`${tour.id}/${step.id}: ${step.target}`);
          }
          continue;
        }

        missing.push(`${tour.id}/${step.id}: selector no soportado ${step.target}`);
      }
    }

    expect(missing).toEqual([]);
  });
});

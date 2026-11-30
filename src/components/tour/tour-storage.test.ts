import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import {
  getTourRecord,
  hasSeenTour,
  readTourState,
  TOUR_STORAGE_KEY,
  writeTourStatus,
} from "@/components/tour/tour-storage";

describe("tour-storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("guarda y lee el estado de un recorrido", () => {
    writeTourStatus("basics", "completed", 1);

    const state = readTourState();
    expect(state.basics?.status).toBe("completed");
    expect(state.basics?.version).toBe(1);
    expect(typeof state.basics?.updatedAt).toBe("string");
  });

  it("el estado se guarda bajo la clave con versión", () => {
    writeTourStatus("basics", "skipped", 1);

    expect(window.localStorage.getItem(TOUR_STORAGE_KEY)).toContain("basics");
  });

  it("un recorrido saltado también cuenta como visto", () => {
    writeTourStatus("basics", "skipped", 1);

    expect(hasSeenTour("basics", 1)).toBe(true);
    expect(getTourRecord("basics", 1)?.status).toBe("skipped");
  });

  it("un recorrido que no se ha visto no está en el estado", () => {
    expect(hasSeenTour("basics", 1)).toBe(false);
    expect(getTourRecord("basics", 1)).toBeNull();
  });

  it("si la versión del contenido cambia, el recorrido vuelve a estar disponible", () => {
    writeTourStatus("basics", "completed", 1);

    // Mismo recorrido, contenido nuevo: se vuelve a ofrecer.
    expect(hasSeenTour("basics", 1)).toBe(true);
    expect(hasSeenTour("basics", 2)).toBe(false);
    expect(getTourRecord("basics", 2)).toBeNull();
  });

  it("un estado corrupto no rompe la app", () => {
    window.localStorage.setItem(TOUR_STORAGE_KEY, "{esto no es json");

    expect(readTourState()).toEqual({});
  });

  it("un estado con formas raras se descarta", () => {
    window.localStorage.setItem(
      TOUR_STORAGE_KEY,
      JSON.stringify({ basics: "no soy un registro", otros: { status: "x" } }),
    );

    expect(readTourState()).toEqual({});
  });

  it("sin almacenamiento disponible no rompe nada", () => {
    expect(readTourState(null)).toEqual({});
    expect(hasSeenTour("basics", 1, null)).toBe(false);
    expect(() => writeTourStatus("basics", "completed", 1, null)).not.toThrow();
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { useEffect, type MutableRefObject } from "react";

import {
  TourProvider,
  useTour,
  type TourController,
} from "@/components/tour/tour-engine";
import { TourOverlay } from "@/components/tour/tour-overlay";
import { type TourDefinition } from "@/components/tour/tour-types";
import { LocaleProvider } from "@/i18n";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));

const TOURS: TourDefinition[] = [
  {
    id: "basics",
    title: "Primeros pasos",
    summary: "Un paseo rápido por la app.",
    route: "/",
    version: 1,
    steps: [
      {
        id: "one",
        target: '[data-tour="one"]',
        title: "Paso uno",
        body: "El primer paso.",
      },
      {
        id: "two",
        target: '[data-tour="two"]',
        title: "Paso dos",
        body: "El segundo paso.",
      },
      {
        id: "three",
        target: '[data-tour="no-existe"]',
        title: "Paso tres",
        body: "El tercer paso (sin ancla).",
      },
    ],
  },
];

interface HarnessProps {
  controllerRef: MutableRefObject<TourController | null>;
}

function Harness({ controllerRef }: HarnessProps) {
  const controller = useTour();

  useEffect(() => {
    controllerRef.current = controller;
  }, [controller, controllerRef]);

  return (
    <div id="doly-app-root">
      <div data-tour="one">Uno</div>
      <div data-tour="two">Dos</div>
      <button type="button" onClick={() => controller.start("basics")}>
        Empezar
      </button>
    </div>
  );
}

function renderTour(): MutableRefObject<TourController | null> {
  const controllerRef: MutableRefObject<TourController | null> = {
    current: null,
  };

  render(
    <LocaleProvider initialLocale="es">
      <TourProvider tours={TOURS}>
        <Harness controllerRef={controllerRef} />
        <TourOverlay />
      </TourProvider>
    </LocaleProvider>,
  );

  return controllerRef;
}

describe("tour-engine", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("no muestra nada hasta que se arranca un recorrido", () => {
    renderTour();

    expect(screen.queryByTestId("tour-popover")).not.toBeInTheDocument();
  });

  it("arranca en el primer paso y muestra su texto", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));

    const popover = await screen.findByTestId("tour-popover");
    expect(popover).toBeInTheDocument();
    expect(screen.getByText("Paso uno")).toBeInTheDocument();
    expect(screen.getByText("El primer paso.")).toBeInTheDocument();
  });

  it("el contador va de uno en uno", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => {
      expect(screen.getByText("Paso dos")).toBeInTheDocument();
    });
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("el botón de atrás vuelve al paso anterior", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => {
      expect(screen.getByText("Paso dos")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    await waitFor(() => {
      expect(screen.getByText("Paso uno")).toBeInTheDocument();
    });
  });

  it("el foco entra en la tarjeta del recorrido", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    const popover = await screen.findByTestId("tour-popover");

    await waitFor(() => {
      expect(document.activeElement).toBe(popover);
    });
  });

  it("la app queda inerte mientras el recorrido está en marcha", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    const root = document.getElementById("doly-app-root");
    expect(root?.hasAttribute("inert")).toBe(true);
  });

  it("el foco vuelve al botón que lo abrió al terminar", async () => {
    renderTour();

    const trigger = screen.getByRole("button", { name: "Empezar" });
    trigger.focus();
    fireEvent.click(trigger);
    await screen.findByTestId("tour-popover");

    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => {
      expect(screen.getByText("Paso dos")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("tour-next"));

    await waitFor(
      () => {
        const raw = window.localStorage.getItem("doly.tour.v1");
        expect(raw).toContain('"status":"completed"');
      },
      { timeout: 5000 },
    );

    await waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });
  }, 10000);

  it("la tecla Escape cierra el recorrido", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByTestId("tour-popover")).not.toBeInTheDocument();
    });
  });

  it("saltar cierra el recorrido y lo marca como saltado", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    fireEvent.click(screen.getByRole("button", { name: "Saltar" }));

    await waitFor(() => {
      expect(screen.queryByTestId("tour-popover")).not.toBeInTheDocument();
    });

    const raw = window.localStorage.getItem("doly.tour.v1");
    expect(raw).toContain('"status":"skipped"');
  });

  it("terminar el recorrido lo marca como terminado", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    // Dos pasos hasta el final; el tercero no tiene ancla y se salta.
    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => {
      expect(screen.getByText("Paso dos")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("tour-next"));

    // El tercer paso no tiene ancla: el motor lo salta y termina el recorrido.
    await waitFor(
      () => {
        const raw = window.localStorage.getItem("doly.tour.v1");
        expect(raw).toContain('"status":"completed"');
      },
      { timeout: 5000 },
    );
  }, 10000);

  it("un paso sin ancla se salta y el recorrido sigue", async () => {
    renderTour();

    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));
    await screen.findByTestId("tour-popover");

    fireEvent.click(screen.getByTestId("tour-next"));
    await waitFor(() => {
      expect(screen.getByText("Paso dos")).toBeInTheDocument();
    });

    // El paso tres no tiene ancla: el motor lo salta y termina el recorrido.
    fireEvent.click(screen.getByTestId("tour-next"));

    await waitFor(
      () => {
        expect(screen.queryByTestId("tour-popover")).not.toBeInTheDocument();
      },
      { timeout: 5000 },
    );
  }, 10000);
});

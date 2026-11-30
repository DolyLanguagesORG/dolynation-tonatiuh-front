import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import type { ReactNode } from "react";

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...rest
  }: {
    children: ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("@/context", () => ({
  useAuth: () => ({
    user: {
      id: 7,
      email: "student@example.com",
      fullName: "Ada Lovelace",
      role: "student",
      subscriptionTier: "dolly_pro",
      currentStreak: 3,
      lastStreakDate: null,
      emailVerifiedAt: "2026-11-10T10:00:00.000Z",
      locale: "es",
      createdAt: "2026-11-10T10:00:00.000Z",
    },
    accessPhase: "ready",
    isAuthenticated: true,
    logout: jest.fn(async () => {}),
  }),
}));

import { Sidebar } from "@/components/layout/sidebar";
import { PwaInstallDialog } from "@/components/pwa/pwa-install-dialog";
import {
  detectInstallPlatform,
  PwaInstallProvider,
} from "@/components/pwa/use-pwa-install";
import { ToastViewport } from "@/components/ui";
import { ToastProvider } from "@/context/toast-context";
import { LocaleProvider } from "@/i18n";
import { friendsService, readingsService } from "@/lib";

const ORIGINAL_USER_AGENT = window.navigator.userAgent;
const ORIGINAL_MAX_TOUCH_POINTS = window.navigator.maxTouchPoints;
const ORIGINAL_MATCH_MEDIA = window.matchMedia;

function setNavigatorEnv(userAgent: string, maxTouchPoints = 0): void {
  Object.defineProperty(window.navigator, "userAgent", {
    configurable: true,
    value: userAgent,
  });
  Object.defineProperty(window.navigator, "maxTouchPoints", {
    configurable: true,
    value: maxTouchPoints,
  });
}

function mockMatchMedia(standalone = false): void {
  window.matchMedia = jest.fn((query: string) => ({
    matches: standalone && query === "(display-mode: standalone)",
    media: query,
    onchange: null,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })) as unknown as typeof window.matchMedia;
}

function renderInstallHarness(locale: "es" | "en" | "fr" | "it" = "es") {
  return render(
    <LocaleProvider initialLocale={locale}>
      <ToastProvider>
        <PwaInstallProvider>
          <Sidebar isOpen={false} onClose={() => {}} />
          <PwaInstallDialog />
        </PwaInstallProvider>
        <ToastViewport />
      </ToastProvider>
    </LocaleProvider>,
  );
}

describe("PWA Install button & guide dialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMatchMedia(false);
    setNavigatorEnv(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      0,
    );
    jest
      .spyOn(friendsService, "listIncomingRequests")
      .mockResolvedValue({ message: "ok", data: [] });
    jest
      .spyOn(friendsService, "listStreaks")
      .mockResolvedValue({ message: "ok", data: [] });
    jest
      .spyOn(readingsService, "listPending")
      .mockResolvedValue({ message: "ok", data: [] });
  });

  afterEach(() => {
    setNavigatorEnv(ORIGINAL_USER_AGENT, ORIGINAL_MAX_TOUCH_POINTS);
    window.matchMedia = ORIGINAL_MATCH_MEDIA;
    jest.restoreAllMocks();
  });

  it("detects ios, iPadOS desktop UA, chromium browsers, and firefox/other cleanly", () => {
    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
        5,
      ),
    ).toBe("ios");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
        5,
      ),
    ).toBe("ios");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
        0,
      ),
    ).toBe("chromium");

    expect(
      detectInstallPlatform(
        "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
        0,
      ),
    ).toBe("other");
  });

  it("opens platform-specific install guide when native prompt is unavailable and closes with button or cancel", async () => {
    const user = userEvent.setup();
    setNavigatorEnv(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
      5,
    );

    renderInstallHarness("es");

    const installBtn = await screen.findByTestId("sidebar-install-app");
    expect(installBtn).toHaveTextContent("Instalar app");

    await user.click(installBtn);

    const dialog = await screen.findByTestId("pwa-install-dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent("En iPhone o iPad (Safari)");

    await user.click(screen.getByRole("button", { name: "Entendido" }));
    await waitFor(() => {
      expect(screen.queryByTestId("pwa-install-dialog")).not.toBeInTheDocument();
    });

    await user.click(installBtn);
    const reopenedDialog = await screen.findByTestId("pwa-install-dialog");
    fireEvent(reopenedDialog, new Event("cancel", { cancelable: true }));
    await waitFor(() => {
      expect(screen.queryByTestId("pwa-install-dialog")).not.toBeInTheDocument();
    });
  });

  it("triggers deferred beforeinstallprompt on click and hides button plus shows toast on appinstalled", async () => {
    const user = userEvent.setup();
    renderInstallHarness("es");

    const installBtn = await screen.findByTestId("sidebar-install-app");

    const promptMock = jest.fn(async () => {});
    const beforeInstallEvent = new Event("beforeinstallprompt", {
      cancelable: true,
    }) as Event & {
      platforms: string[];
      userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
      prompt: () => Promise<void>;
    };
    beforeInstallEvent.platforms = ["web"];
    beforeInstallEvent.userChoice = Promise.resolve({
      outcome: "accepted",
      platform: "web",
    });
    beforeInstallEvent.prompt = promptMock;

    act(() => {
      window.dispatchEvent(beforeInstallEvent);
    });

    expect(beforeInstallEvent.defaultPrevented).toBe(true);

    await user.click(installBtn);
    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("pwa-install-dialog")).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });

    await waitFor(() => {
      expect(
        screen.queryByTestId("sidebar-install-app"),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByText("DolyNation se instaló en tu dispositivo."),
    ).toBeInTheDocument();
  });

  it("hides sidebar install button when already running in standalone display mode", async () => {
    mockMatchMedia(true);
    renderInstallHarness("es");

    await waitFor(() => {
      expect(screen.getByTestId("tour-hub-link")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("sidebar-install-app")).not.toBeInTheDocument();
  });
});

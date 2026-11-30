"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { useToast } from "@/context/toast-context";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import { useLocale } from "@/i18n";

/** Evento estándar no tipado en DOM lib usado por Chromium para instalar PWAs. */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

export type InstallPlatform = "ios" | "chromium" | "other";

export type InstallActionOutcome = "accepted" | "dismissed" | "guide";

export interface PwaInstallController {
  /** `true` cuando el botón de instalación debe mostrarse (no instalada aún). */
  showInstallButton: boolean;
  /** `true` cuando la app ya corre en modo instalado o se instaló en esta sesión. */
  isInstalled: boolean;
  /** `true` si el navegador expuso `beforeinstallprompt` para instalación directa. */
  canPromptNative: boolean;
  /** `true` mientras el diálogo nativo de instalación está abierto. */
  isPrompting: boolean;
  /** `true` cuando el modal con pasos manuales está abierto. */
  isGuideOpen: boolean;
  /** Familia de navegador detectada para mostrar pasos específicos en el respaldo. */
  platform: InstallPlatform;
  /** Dispara la instalación nativa si está disponible, o abre la guía manual. */
  install: () => Promise<InstallActionOutcome>;
  /** Cierra el modal de guía manual de instalación. */
  closeGuide: () => void;
}

const STANDALONE_QUERIES = [
  "(display-mode: standalone)",
  "(display-mode: window-controls-overlay)",
] as const;

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

/**
 * Determina la familia de navegador/plataforma para mostrar instrucciones de
 * instalación precisas cuando `beforeinstallprompt` no está disponible.
 */
export function detectInstallPlatform(
  userAgent: string,
  maxTouchPoints = 0,
): InstallPlatform {
  const ua = userAgent || "";

  // iPadOS en Safari de escritorio se anuncia como Macintosh con puntos táctiles.
  const isAppleMobile =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  if (isAppleMobile && !/Windows Phone|Android/i.test(ua)) {
    return "ios";
  }

  if (
    /(Chrome|CriOS|Chromium|Edg|Brave|OPR|SamsungBrowser)\//i.test(ua) &&
    !/Firefox|FxiOS|Seamonkey/i.test(ua)
  ) {
    return "chromium";
  }

  return "other";
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as NavigatorWithStandalone;
  if (nav.standalone === true) return true;
  if (typeof window.matchMedia !== "function") return false;

  return STANDALONE_QUERIES.some((query) => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  });
}

function subscribeStandalone(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const cleanups: Array<() => void> = [];

  if (typeof window.matchMedia === "function") {
    for (const query of STANDALONE_QUERIES) {
      try {
        const mql = window.matchMedia(query);
        const handler = () => onStoreChange();
        if (typeof mql.addEventListener === "function") {
          mql.addEventListener("change", handler);
          cleanups.push(() => mql.removeEventListener("change", handler));
        } else if (typeof mql.addListener === "function") {
          mql.addListener(handler);
          cleanups.push(() => mql.removeListener(handler));
        }
      } catch {
        // Ignora navegadores que no reconozcan una media query específica.
      }
    }
  }

  const handleInstalled = () => onStoreChange();
  window.addEventListener("appinstalled", handleInstalled);
  cleanups.push(() =>
    window.removeEventListener("appinstalled", handleInstalled),
  );

  return () => {
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}

const NOOP_PWA_INSTALL_CONTROLLER: PwaInstallController = {
  showInstallButton: false,
  isInstalled: false,
  canPromptNative: false,
  isPrompting: false,
  isGuideOpen: false,
  platform: "other",
  install: async () => "guide",
  closeGuide: () => {},
};

const PwaInstallContext = createContext<PwaInstallController>(
  NOOP_PWA_INSTALL_CONTROLLER,
);

/**
 * Proveedor global de instalación PWA: captura `beforeinstallprompt`, escucha
 * `appinstalled` y expone un fallback guiado cuando el navegador no permite
 * disparar el diálogo nativo automáticamente.
 */
export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const toast = useToast();
  const isHydrated = useIsHydrated();
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false,
  );

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedByEvent, setInstalledByEvent] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const dictRef = useRef(t);
  useEffect(() => {
    dictRef.current = t;
  }, [t]);

  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalledByEvent(true);
      setIsGuideOpen(false);
      toastRef.current.success(dictRef.current.pwaInstall.installedToast);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  useEffect(() => {
    deferredPromptRef.current = deferredPrompt;
  }, [deferredPrompt]);

  const install = useCallback(async (): Promise<InstallActionOutcome> => {
    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) {
      setIsGuideOpen(true);
      return "guide";
    }

    setIsPrompting(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setDeferredPrompt(null);
      deferredPromptRef.current = null;
      return choice.outcome === "accepted" ? "accepted" : "dismissed";
    } catch {
      setDeferredPrompt(null);
      deferredPromptRef.current = null;
      setIsGuideOpen(true);
      return "guide";
    } finally {
      setIsPrompting(false);
    }
  }, []);

  const closeGuide = useCallback(() => {
    setIsGuideOpen(false);
  }, []);

  const isInstalled = isStandalone || installedByEvent;
  const showInstallButton = isHydrated && !isInstalled;
  const platform: InstallPlatform = isHydrated
    ? detectInstallPlatform(
        window.navigator.userAgent,
        window.navigator.maxTouchPoints,
      )
    : "other";

  const value = useMemo<PwaInstallController>(
    () => ({
      showInstallButton,
      isInstalled,
      canPromptNative: deferredPrompt !== null,
      isPrompting,
      isGuideOpen,
      platform,
      install,
      closeGuide,
    }),
    [
      closeGuide,
      deferredPrompt,
      install,
      isGuideOpen,
      isInstalled,
      isPrompting,
      platform,
      showInstallButton,
    ],
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
    </PwaInstallContext.Provider>
  );
}

/**
 * Devuelve el controlador global de instalación PWA. Fuera de `PwaInstallProvider`
 * retorna un controlador seguro inerte (`showInstallButton: false`).
 */
export function usePwaInstall(): PwaInstallController {
  return useContext(PwaInstallContext);
}

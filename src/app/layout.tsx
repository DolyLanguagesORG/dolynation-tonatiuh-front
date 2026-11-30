import { SerwistProvider } from "@serwist/turbopack/react";
import { ThemeProvider } from "flowbite-react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";

import { SessionHistoryGuard } from "@/components/auth";
import { AppShell } from "@/components/layout";
import { PwaInstallDialog } from "@/components/pwa/pwa-install-dialog";
import { OfflineSync } from "@/components/pwa/use-offline-sync";
import { PwaInstallProvider } from "@/components/pwa/use-pwa-install";
import { ToastViewport } from "@/components/ui";
import { dolyFlowbiteTheme } from "@/components/ui/flowbite-theme";
import { TourRoot } from "@/components/tour";
import {
  AuthProvider,
  NavigationGuardProvider,
  ToastProvider,
} from "@/context";
import { getDictionary, LocaleProvider } from "@/i18n";
import { getServerLocale } from "@/i18n/server-locale";
import { isDesignSystemEnabled } from "@/lib/feature-flags";
import { buildRootMetadata, buildSiteStructuredData } from "@/lib/seo";
import { getServerInitialAuthState } from "@/lib/server";
import { getRequestSiteUrl } from "@/lib/server/site-url";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const editorialSerif = Newsreader({
  variable: "--font-editorial-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  colorScheme: "light",
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, siteUrl] = await Promise.all([
    getServerLocale(),
    getRequestSiteUrl(),
  ]);
  const dict = getDictionary(locale);

  return buildRootMetadata(dict, locale, siteUrl);
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [initialLocale, initialAuth, siteUrl] = await Promise.all([
    getServerLocale(),
    getServerInitialAuthState(),
    getRequestSiteUrl(),
  ]);
  const designSystemEnabled = isDesignSystemEnabled();
  const disableServiceWorker = process.env.NEXT_PUBLIC_DISABLE_SW === "1";
  const dict = getDictionary(initialLocale);
  const structuredDataJson = JSON.stringify(
    buildSiteStructuredData(dict, initialLocale, siteUrl),
  ).replace(/</g, "\\u003c");

  return (
    <html
      lang={initialLocale}
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${editorialSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-secondary-soft text-heading font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredDataJson }}
        />
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={disableServiceWorker}
          cacheOnNavigation={false}
          reloadOnOnline={false}
        >
          <ThemeProvider theme={dolyFlowbiteTheme}>
            <LocaleProvider initialLocale={initialLocale}>
              <ToastProvider>
                <AuthProvider initialAuth={initialAuth}>
                  <OfflineSync />
                  <PwaInstallProvider>
                    <NavigationGuardProvider>
                      <SessionHistoryGuard />
                      {/* El motor de los recorridos guiados. Va dentro del
                          `AuthProvider` (necesita saber si la cuenta ya está
                          lista) y del `LocaleProvider` (los textos del tour
                          salen del diccionario). */}
                      <TourRoot>
                        <AppShell designSystemEnabled={designSystemEnabled}>
                          {children}
                        </AppShell>
                      </TourRoot>
                    </NavigationGuardProvider>
                    <PwaInstallDialog />
                  </PwaInstallProvider>
                </AuthProvider>
                <ToastViewport />
              </ToastProvider>
            </LocaleProvider>
          </ThemeProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}

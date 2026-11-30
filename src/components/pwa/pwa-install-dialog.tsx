"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

import {
  usePwaInstall,
  type InstallPlatform,
} from "@/components/pwa/use-pwa-install";
import { Button, Heading, Icon, IconButton, Text } from "@/components/ui";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import { useLocale, type Dictionary } from "@/i18n";

interface PlatformGuideCopy {
  title: string;
  intro?: string;
  steps: string[];
}

function getPlatformGuide(
  platform: InstallPlatform,
  p: Dictionary["pwaInstall"],
): PlatformGuideCopy {
  if (platform === "ios") {
    return {
      title: p.iosTitle,
      steps: [p.iosStep1, p.iosStep2, p.iosStep3],
    };
  }
  if (platform === "chromium") {
    return {
      title: p.chromiumTitle,
      intro: p.chromiumIntro,
      steps: [p.chromiumStep1, p.chromiumStep2, p.chromiumStep3],
    };
  }
  return {
    title: p.otherTitle,
    intro: p.otherIntro,
    steps: [p.otherStep1, p.otherStep2],
  };
}

/**
 * Modal accesible con instrucciones de respaldo para instalar la PWA cuando el
 * navegador no expuso `beforeinstallprompt` (iOS Safari, Firefox o tras un
 * descarte/desinstalación reciente).
 */
export function PwaInstallDialog() {
  const { isGuideOpen, closeGuide, platform } = usePwaInstall();
  const { t } = useLocale();
  const isHydrated = useIsHydrated();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isGuideOpen) {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      return;
    }

    if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }, [isGuideOpen]);

  if (!isHydrated || !isGuideOpen || typeof document === "undefined") {
    return null;
  }

  const p = t.pwaInstall;
  const guide = getPlatformGuide(platform, p);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        closeGuide();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          closeGuide();
        }
      }}
      data-testid="pwa-install-dialog"
      className="m-auto max-h-[90dvh] w-[min(100%-2rem,32rem)] rounded-base border border-default bg-surface p-0 text-heading shadow-xl backdrop:bg-brand/45 backdrop:backdrop-blur-[1px]"
    >
      <div className="flex max-h-[90dvh] flex-col gap-5 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Icon name="download" size="md" className="text-brand" />
              <Heading id={titleId} as="h2" variant="subsection">
                {p.dialogTitle}
              </Heading>
            </div>
            <Text id={descriptionId} variant="small" tone="muted">
              {p.dialogSubtitle}
            </Text>
          </div>
          <IconButton
            icon="close"
            variant="ghost"
            size="sm"
            aria-label={p.dialogCloseAria}
            onClick={closeGuide}
          />
        </div>

        <div className="flex flex-col gap-3 rounded-base border border-default bg-neutral-primary-soft p-4">
          <Heading as="h3" variant="card">
            {guide.title}
          </Heading>
          {guide.intro ? (
            <Text variant="small" tone="muted">
              {guide.intro}
            </Text>
          ) : null}
          <ol className="flex flex-col gap-2.5">
            {guide.steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border border-default-strong bg-surface font-mono text-[11px] font-bold text-heading">
                  {idx + 1}
                </span>
                <Text as="span" variant="small" className="leading-relaxed">
                  {step}
                </Text>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex items-start gap-2 rounded-base border border-default bg-neutral-secondary-soft px-3.5 py-2.5">
          <Icon name="info" size="sm" className="mt-0.5 text-muted" />
          <Text variant="caption" tone="muted" className="leading-relaxed">
            {p.alreadyInstalledNote}
          </Text>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={closeGuide}>
            {p.dialogGotItButton}
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

"use client";

import { Button, Card, Eyebrow, Heading, Icon, Text } from "@/components/ui";
import { useLocale } from "@/i18n";
import { useTour } from "@/components/tour/tour-engine";

/**
 * La tarjeta de ayuda del perfil.
 *
 * El mismo hub que abre el botón `?` de la cabecera, pero en un sitio donde
 * se busca: quien está en su perfil es quien probablemente quiere saber
 * cómo funciona algo.
 */
export function TourHelpCard() {
  const { openCurrentScreenHelp } = useTour();
  const { t } = useLocale();

  return (
    <Card padding="lg" as="section" className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-base border border-default-medium bg-neutral-secondary-soft text-heading"
        >
          <Icon name="help-circle" size="md" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Eyebrow tone="muted">{t.tour.hub.eyebrow}</Eyebrow>
          <Heading as="h2" variant="subsection">
            {t.tour.hub.title}
          </Heading>
          <Text variant="small" tone="muted">
            {t.tour.hub.cardDescription}
          </Text>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="normal-case tracking-normal"
          onClick={openCurrentScreenHelp}
        >
          {t.tour.hub.openButton}
        </Button>
      </div>
    </Card>
  );
}

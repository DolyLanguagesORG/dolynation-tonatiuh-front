"use client";

import { type Dictionary } from "@/i18n";
import { type TourDefinition } from "./tour-types";

/**
 * Los recorridos concretos de la app.
 *
 * Cada recorrido es una lista de pasos: dónde se resalta (`target`), qué se
 * dice (`title` y `body`) y en qué circunstancias el paso aplica (`when`).
 *
 * Los **textos** no viven aquí: salen del diccionario (`src/i18n/locales`),
 * así que los cuatro idiomas tienen lo mismo y no hay un texto escrito a
 * mano en el código.
 *
 * El `target` es un selector CSS. Para no depender de clases que cambian con
 * el diseño, los elementos se marcan con `data-tour="<id>"`:
 * - `src/components/layout/sidebar.tsx`
 * - `src/components/layout/header.tsx`
 * - `src/app/_components/*.tsx`
 *
 * Un paso cuyo ancla no aparece **se salta**: el recorrido sigue. Solo un
 * paso marcado como `required` aborta el recorrido entero.
 */
export function buildTourDefinitions(t: Dictionary): TourDefinition[] {
  const basics = t.tour.tours.basics;

  return [
    {
      id: "basics",
      title: basics.title,
      summary: basics.summary,
      route: "/",
      version: 1,
      steps: [
        {
          id: "welcome",
          // Sin ancla: el primer paso se muestra centrado, a pantalla
          // completa, antes de fijar la atención en un elemento concreto.
          target: "",
          placement: "center",
          title: basics.steps.welcome.title,
          body: basics.steps.welcome.body,
        },
        {
          id: "menu",
          target: '[data-tour="sidebar-nav"]',
          placement: "right",
          title: basics.steps.menu.title,
          body: basics.steps.menu.body,
        },
        {
          id: "newReading",
          target: '[data-tour="sidebar-new-reading"]',
          placement: "right",
          title: basics.steps.newReading.title,
          body: basics.steps.newReading.body,
        },
        {
          id: "streak",
          target: '[data-tour="home-streak"]',
          placement: "bottom",
          title: basics.steps.streak.title,
          body: basics.steps.streak.body,
        },
        {
          id: "quickGenerate",
          target: '[data-tour="home-quick-generate"]',
          placement: "top",
          title: basics.steps.quickGenerate.title,
          body: basics.steps.quickGenerate.body,
        },
        {
          id: "recentReadings",
          target: '[data-tour="home-recent-readings"]',
          placement: "top",
          title: basics.steps.recentReadings.title,
          body: basics.steps.recentReadings.body,
        },
        {
          id: "glossary",
          target: '[data-tour="header-glossary"]',
          placement: "bottom",
          title: basics.steps.glossary.title,
          body: basics.steps.glossary.body,
        },
        {
          id: "profile",
          target: '[data-tour="header-settings"]',
          placement: "bottom",
          title: basics.steps.profile.title,
          body: basics.steps.profile.body,
        },
      ],
    },
  ];
}

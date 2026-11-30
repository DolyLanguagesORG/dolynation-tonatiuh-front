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
 * el diseño, los elementos se marcan con `data-tour="<id>"` (los que ya
 * tenían un `id` estable, como `#preferences`, se usan tal cual).
 *
 * Un paso cuyo ancla no aparece **se salta**: el recorrido sigue. Solo un
 * paso marcado como `required` aborta el recorrido entero.
 *
 * El `body` de un paso puede ser una **función** del estado real del
 * usuario: hay recorridos que solo tienen sentido con una cosa o con otra
 * (explicar un glosario vacío no es lo mismo que explicar uno lleno).
 */
export function buildTourDefinitions(t: Dictionary): TourDefinition[] {
  const basics = t.tour.tours.basics;
  const generate = t.tour.tours.generate;
  const readings = t.tour.tours.readings;
  const read = t.tour.tours.read;
  const profile = t.tour.tours.profile;
  const glossary = t.tour.tours.glossary;

  return [
    {
      id: "basics",
      title: basics.title,
      summary: basics.summary,
      route: "/",
      version: 2,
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
    {
      id: "generate",
      title: generate.title,
      summary: generate.summary,
      route: "/generate",
      version: 2,
      steps: [
        {
          id: "language",
          target: '[data-tour="generate-language"]',
          placement: "right",
          title: generate.steps.language.title,
          body: generate.steps.language.body,
        },
        {
          id: "category",
          target: '[data-tour="generate-category"]',
          placement: "right",
          title: generate.steps.category.title,
          body: generate.steps.category.body,
        },
        {
          id: "difficulty",
          target: '[data-tour="generate-difficulty"]',
          placement: "right",
          title: generate.steps.difficulty.title,
          body: generate.steps.difficulty.body,
        },
        {
          id: "size",
          target: '[data-tour="generate-size"]',
          placement: "right",
          title: generate.steps.size.title,
          body: generate.steps.size.body,
        },
        {
          id: "submit",
          target: '[data-tour="generate-submit"]',
          placement: "top",
          title: generate.steps.submit.title,
          body: generate.steps.submit.body,
        },
      ],
    },
    {
      id: "readings",
      title: readings.title,
      summary: readings.summary,
      route: "/readings",
      version: 1,
      steps: [
        {
          id: "list",
          target: '[data-tour="readings-list"]',
          placement: "top",
          title: readings.steps.list.title,
          // Con cero lecturas no hay lista que explicar: el texto cambia.
          body: (context) =>
            context.readingsCount === 0
              ? readings.steps.list.bodyEmpty
              : readings.steps.list.body,
        },
        {
          id: "filters",
          target: '[data-tour="readings-filters"]',
          placement: "bottom",
          title: readings.steps.filters.title,
          body: readings.steps.filters.body,
        },
        {
          id: "newReading",
          target: '[data-tour="readings-new"]',
          placement: "bottom",
          title: readings.steps.newReading.title,
          body: readings.steps.newReading.body,
        },
        {
          id: "delete",
          target: '[data-tour="readings-delete"]',
          placement: "left",
          title: readings.steps.delete.title,
          body: readings.steps.delete.body,
          // Sin lecturas no hay fila de la que borrar: el paso no aplica.
          when: (context) => context.readingsCount > 0,
        },
      ],
    },
    {
      id: "read",
      title: read.title,
      summary: read.summary,
      route: "/readings/*",
      version: 2,
      steps: [
        {
          id: "toolbar",
          target: '[data-tour="reading-toolbar"]',
          placement: "bottom",
          title: read.steps.toolbar.title,
          body: read.steps.toolbar.body,
        },
        {
          id: "article",
          target: '[data-tour="reading-article"]',
          placement: "top",
          title: read.steps.article.title,
          body: read.steps.article.body,
        },
        {
          id: "glossary",
          target: '[data-tour="reading-glossary"]',
          placement: "bottom",
          title: read.steps.glossary.title,
          body: read.steps.glossary.body,
        },
        {
          id: "offline",
          target: '[data-tour="reading-offline"]',
          placement: "bottom",
          title: read.steps.offline.title,
          body: read.steps.offline.body,
        },
        {
          id: "footer",
          target: '[data-tour="reading-footer"]',
          placement: "top",
          title: read.steps.footer.title,
          body: read.steps.footer.body,
          // Solo si la lectura sigue sin evaluarse: si ya está evaluada, el
          // pie no ofrece la evaluación y el paso no diría la verdad.
          when: (context) => !context.isReadingEvaluated,
        },
        {
          id: "evaluationWhat",
          // Sin ancla: son dos pasos que explican qué te van a pedir y cómo
          // te califican. No señalan un botón, explican una idea.
          target: "",
          placement: "center",
          title: read.steps.evaluationWhat.title,
          body: read.steps.evaluationWhat.body,
        },
        {
          id: "evaluationCriteria",
          target: "",
          placement: "center",
          title: read.steps.evaluationCriteria.title,
          body: read.steps.evaluationCriteria.body,
        },
      ],
    },
    {
      id: "profile",
      title: profile.title,
      summary: profile.summary,
      route: "/profile",
      version: 2,
      steps: [
        {
          id: "overview",
          target: '[data-tour="profile-overview"]',
          placement: "bottom",
          title: profile.steps.overview.title,
          body: profile.steps.overview.body,
        },
        {
          id: "streak",
          target: '[data-tour="profile-streak"]',
          placement: "bottom",
          title: profile.steps.streak.title,
          body: profile.steps.streak.body,
        },
        {
          id: "preferences",
          // Esta tarjeta ya tenía un id estable.
          target: "#preferences",
          placement: "top",
          title: profile.steps.preferences.title,
          body: profile.steps.preferences.body,
        },
        {
          id: "subscription",
          target: "#subscription",
          placement: "top",
          title: profile.steps.subscription.title,
          body: profile.steps.subscription.body,
        },
      ],
    },
    {
      id: "glossary",
      title: glossary.title,
      summary: glossary.summary,
      route: "/glossary",
      version: 2,
      steps: [
        {
          id: "stats",
          target: '[data-tour="glossary-stats"]',
          placement: "bottom",
          title: glossary.steps.stats.title,
          // Con el glosario vacío, el texto explica qué aparecerá ahí.
          body: (context) =>
            context.glossaryCount === 0
              ? glossary.steps.stats.bodyEmpty
              : glossary.steps.stats.body,
        },
        {
          id: "filters",
          target: '[data-tour="glossary-filters"]',
          placement: "top",
          title: glossary.steps.filters.title,
          body: glossary.steps.filters.body,
        },
        {
          id: "search",
          target: '[data-tour="glossary-search"]',
          placement: "bottom",
          title: glossary.steps.search.title,
          body: glossary.steps.search.body,
        },
        {
          id: "entry",
          target: '[data-tour="glossary-entry"]',
          placement: "top",
          title: glossary.steps.entry.title,
          body: glossary.steps.entry.body,
          // Sin entradas no hay nada que explicar de una entrada.
          when: (context) => context.glossaryCount > 0,
        },
      ],
    },
  ];
}

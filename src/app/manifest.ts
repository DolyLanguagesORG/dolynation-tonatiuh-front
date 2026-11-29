import type { MetadataRoute } from "next";

import { dictionaries } from "@/i18n/dictionaries";
import { SITE_NAME } from "@/lib/seo";

/** Los datos del manifest, ya resueltos (para poder probarlos sin servidor). */
export interface ManifestParams {
  name: string;
  shortName: string;
  description: string;
  locale: string;
}

/**
 * Construye el manifiesto Web App (`/manifest.webmanifest`) para instalación en
 * navegador de escritorio y dispositivo móvil, accesos directos y marcadores.
 */
export function buildManifest(params: ManifestParams): MetadataRoute.Manifest {
  return {
    id: "/",
    name: params.name,
    short_name: params.shortName,
    description: params.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#fafafa",
    theme_color: "#0a0a0a",
    lang: params.locale,
    dir: "ltr",
    categories: ["education", "books", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

/**
 * Manifiesto Web App (`/manifest.webmanifest`) servido estáticamente por Next.js.
 */
export default function manifest(): MetadataRoute.Manifest {
  return buildManifest({
    name: dictionaries.es.meta.siteTitle,
    shortName: SITE_NAME,
    description: dictionaries.es.meta.siteDescription,
    locale: "es",
  });
}

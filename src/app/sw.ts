/// <reference lib="esnext" />
/// <reference lib="webworker" />

import {
  CacheableResponsePlugin,
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  Serwist,
} from "serwist";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";

/**
 * El service worker de DolyNation.
 *
 * Se compila con **@serwist** (el sucesor de `next-pwa`, abandonada en 2022).
 * La parte critica —la estrategia de cache— esta escrita aqui, a mano y a la
 * vista, en vez de delegarse en la receta por defecto.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LA REGLA QUE GOBIERNA ESTE FICHERO
 *
 *   **Lo que depende de quién eres, NUNCA se cachea.**
 *
 *   - La **API** (`/api/**`): `NetworkOnly`. Son los datos del usuario; si se
 *     cachearan, se le servirían a otra persona (y la app creería que tiene
 *     la sesión de otro).
 *   - Las **navegaciones**: `NetworkFirst` con la copia de respaldo, para
 *     poder leer sin red la página que ya se visitó.
 *   - Los **assets** (`/_next/static/**` y los estáticos): `CacheFirst`.
 *     Llevan hash en el nombre, así que nunca cambian.
 *
 * Los datos del usuario que la app necesita sin red (el texto de la lectura,
 * las respuestas pendientes) **no viven aquí**: viven en **IndexedDB** (la
 * capa de datos local) y se sincronizan con la cola.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LO QUE QUEDA CACHEADO (y por que esta bien)
 *
 * El HTML cacheado **lleva el nombre y el correo** de la persona (el layout
 * los mete en el HTML para el primer pintado). Lo que **no** lleva son los
 * tokens: esos van en cookies `HttpOnly`, que el service worker no toca.
 *
 * El riesgo real es acotado:
 *
 *   - el cache es **del dispositivo** (el del navegador de esa persona);
 *   - **expira en un dia**;
 *   - **se borra al cerrar sesion** (mensaje al service worker);
 *   - y sin la cache, la recarga sin red no arranca: esa es la funcion.
 *
 * El caso limite: dos personas en el **mismo** dispositivo sin cerrar sesion
 * entre una y otra. Para eso esta el boton de cerrar sesion. La alternativa
 * (una "shell" estatica sin datos de sesion) haria que la recarga sin red
 * no llegara a mostrar la lectura: se perderia la funcion principal.
 * ─────────────────────────────────────────────────────────────────────────────
 */

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // Este atributo lo sustituye Serwist por el manifiesto de precache real.
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const unDia = 60 * 60 * 24;
const unAno = unDia * 365;
const PUBLIC_STATIC_EXT_RE =
  /\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest)$/;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  // El precarga del navegador no ayuda aqui: las navegaciones son dinamicas.
  navigationPreload: false,

  runtimeCaching: [
    {
      // 1. La API: **nunca** se cachea.
      matcher: ({ url, sameOrigin }) =>
        sameOrigin && url.pathname.startsWith("/api/"),
      handler: new NetworkOnly(),
    },
    {
      // 2. Las navegaciones: red primero; si no hay red, la copia de la
      //    pagina (que es lo que permite leer la historia sin conexion).
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkFirst({
        cacheName: "doly-pages",
        networkTimeoutSeconds: 4,
        matchOptions: {
          ignoreVary: true,
        },
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 32,
            // Al expirar, se borra la copia: el HTML lleva el estado de
            // sesion y no debe quedarse en el dispositivo indefinidamente.
            maxAgeSeconds: unDia,
            purgeOnQuotaError: true,
          }),
        ],
      }),
    },
    {
      // 3. Los assets de Next (llevan hash: no cambian nunca).
      matcher: ({ url, sameOrigin }) =>
        sameOrigin && url.pathname.startsWith("/_next/static/"),
      handler: new CacheFirst({
        cacheName: "doly-assets",
        matchOptions: {
          ignoreVary: true,
        },
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 300,
            maxAgeSeconds: unAno,
          }),
        ],
      }),
    },
    {
      // 4. Los demas assets publicos (iconos, fuentes, imagenes, webmanifest).
      matcher: ({ url, sameOrigin }) =>
        sameOrigin && PUBLIC_STATIC_EXT_RE.test(url.pathname),
      handler: new CacheFirst({
        cacheName: "doly-static",
        matchOptions: {
          ignoreVary: true,
        },
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 80,
            maxAgeSeconds: unAno,
          }),
        ],
      }),
    },
  ],

  // Si no hay red y la pagina no esta cacheada, se sirve la pagina offline
  // (una shell minima, sin datos de sesion).
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.setCatchHandler(async ({ request }) => {
  if (request.destination === "document" || request.mode === "navigate") {
    const precached = await serwist.matchPrecache("/offline");
    if (precached) return precached;
    const pagesCache = await caches.open("doly-pages");
    const cachedOffline = await pagesCache.match(
      new URL("/offline", self.location.origin).toString(),
      { ignoreVary: true },
    );
    if (cachedOffline) return cachedOffline;
  }
  return Response.error();
});

serwist.addEventListeners();

/**
 * Extrae URLs unicas de chunks y fuentes estaticas de Next.js presentes en el HTML
 * para que en modo desarrollo (sin precache de build) la página hidrate sin red.
 */
function extractNextStaticAssets(html: string): string[] {
  const matches = html.match(/\/_next\/static\/[^"'\\<>\s)]+/g) ?? [];
  const urls = new Set<string>();
  for (const rawPath of matches) {
    try {
      const parsed = new URL(rawPath, self.location.origin);
      if (parsed.origin === self.location.origin) {
        urls.add(parsed.toString());
      }
    } catch {
      // Ignorar referencias malformadas.
    }
  }
  return Array.from(urls);
}

/** Cachea un recurso estático del mismo origen si no existe ya en ninguna caché. */
async function cacheStaticAssetIfMissing(
  cache: Cache,
  url: string,
): Promise<void> {
  try {
    if (await caches.match(url, { ignoreVary: true })) {
      return;
    }
    const assetResponse = await fetch(url, { credentials: "same-origin" });
    if (assetResponse.ok && !assetResponse.redirected) {
      await cache.put(url, assetResponse);
    }
  } catch {
    // Un asset individual no bloquea al resto.
  }
}

/**
 * La pagina se guarda cuando se pide.
 *
 * El service worker se registra **despues** de que la pagina se haya
 * cargado, asi que la primera visita **no** pasa por el: si la red se cae
 * justo despues, la recarga se queda en la pagina de "sin conexion" en vez
 * de mostrar lo que la persona estaba leyendo.
 *
 * Por eso la pagina le pide al service worker que guarde la URL actual en
 * cuanto este activo, junto con sus chunks `/_next/static/*` y el manifiesto.
 */
self.addEventListener("message", (event) => {
  const datos = event.data as
    | { type?: string; url?: string; urls?: string[] }
    | undefined;
  if (datos?.type === "DOLY_CLEAR_CACHES") {
    event.waitUntil(caches.delete("doly-pages"));
    return;
  }
  if (datos?.type === "DOLY_CACHE_ASSETS" && Array.isArray(datos.urls)) {
    const rawUrls = datos.urls;
    event.waitUntil(
      (async () => {
        try {
          const [assetsCache, staticCache] = await Promise.all([
            caches.open("doly-assets"),
            caches.open("doly-static"),
          ]);
          const tasks: Promise<void>[] = [];
          for (const rawUrl of rawUrls) {
            if (typeof rawUrl !== "string") continue;
            try {
              const parsed = new URL(rawUrl, self.location.origin);
              if (parsed.origin !== self.location.origin) continue;
              const targetUrl = parsed.toString();
              if (parsed.pathname.startsWith("/_next/static/")) {
                tasks.push(cacheStaticAssetIfMissing(assetsCache, targetUrl));
              } else if (PUBLIC_STATIC_EXT_RE.test(parsed.pathname)) {
                tasks.push(cacheStaticAssetIfMissing(staticCache, targetUrl));
              }
            } catch {
              // Ignorar URLs inválidas.
            }
          }
          await Promise.all(tasks);
        } catch {
          // Mejor esfuerzo para assets secundarios en desarrollo.
        } finally {
          event.ports?.[0]?.postMessage({ ok: true });
        }
      })(),
    );
    return;
  }
  if (datos?.type !== "DOLY_CACHE_PAGE" || typeof datos.url !== "string") {
    return;
  }
  event.waitUntil(
    (async () => {
      try {
        const parsedUrl = new URL(datos.url as string, self.location.origin);
        if (parsedUrl.origin !== self.location.origin) return;

        const respuesta = await fetch(parsedUrl.toString(), {
          credentials: "same-origin",
        });
        if (!respuesta.ok || respuesta.redirected) return;

        const html = await respuesta.clone().text();
        const pagesCache = await caches.open("doly-pages");
        await pagesCache.put(parsedUrl.toString(), respuesta);

        const [assetsCache, staticCache] = await Promise.all([
          caches.open("doly-assets"),
          caches.open("doly-static"),
        ]);
        const assetUrls = extractNextStaticAssets(html);
        const manifestUrl = new URL(
          "/manifest.webmanifest",
          self.location.origin,
        ).toString();

        await Promise.all([
          ...assetUrls.map((assetUrl) =>
            cacheStaticAssetIfMissing(assetsCache, assetUrl),
          ),
          cacheStaticAssetIfMissing(staticCache, manifestUrl),
        ]);
      } catch {
        // Si no se puede guardar, la pagina se guardara en la proxima
        // navegacion.
      } finally {
        event.ports?.[0]?.postMessage({ ok: true });
      }
    })(),
  );
});

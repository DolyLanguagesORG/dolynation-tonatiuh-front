import type { NextRequest } from "next/server";

import {
  ACCESS_COOKIE_NAME,
  MFA_CHALLENGE_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "@/lib/server/auth-cookies";

export const STATE_CHANGING_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

export type BffCsrfValidationResult =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Resuelve el origen público esperado de la petición entrante al BFF,
 * contemplando cabeceras de proxy inverso (`x-forwarded-proto`, `x-forwarded-host`).
 */
export function resolveExpectedRequestOrigin(request: NextRequest): string {
  const rawProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const rawHost = (
    request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  )
    ?.split(",")[0]
    ?.trim();

  if (rawHost && !/[\s/\\]/.test(rawHost)) {
    const protocol =
      rawProto === "http" || rawProto === "https"
        ? rawProto
        : request.nextUrl.protocol === "https:"
          ? "https"
          : "http";
    try {
      return new URL(`${protocol}://${rawHost}`).origin;
    } catch {
      return request.nextUrl.origin;
    }
  }

  return request.nextUrl.origin;
}

/**
 * Valida defensa anti-CSRF basada en `Origin`, `Referer` y `Sec-Fetch-Site`
 * para mutaciones (`POST`, `PUT`, `PATCH`, `DELETE`) recibidas en `/api/v1/*`.
 */
export function validateBffCsrf(
  request: NextRequest,
): BffCsrfValidationResult {
  const method = request.method.toUpperCase();
  if (!STATE_CHANGING_METHODS.has(method)) {
    return { allowed: true };
  }

  const secFetchSite =
    request.headers.get("sec-fetch-site")?.trim().toLowerCase() ?? "";
  if (secFetchSite === "cross-site") {
    return { allowed: false, reason: "cross_site_fetch" };
  }

  const expectedOrigin = resolveExpectedRequestOrigin(request);

  const rawOrigin = request.headers.get("origin")?.trim() ?? "";
  if (rawOrigin) {
    if (rawOrigin.toLowerCase() === "null") {
      return { allowed: false, reason: "null_origin" };
    }
    try {
      const parsedOrigin = new URL(rawOrigin).origin;
      if (parsedOrigin !== expectedOrigin) {
        return { allowed: false, reason: "origin_mismatch" };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "origin_mismatch" };
    }
  }

  const rawReferer = request.headers.get("referer")?.trim() ?? "";
  if (rawReferer) {
    try {
      const parsedReferer = new URL(rawReferer).origin;
      if (parsedReferer !== expectedOrigin) {
        return { allowed: false, reason: "referer_mismatch" };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "referer_mismatch" };
    }
  }

  const hasAuthCookie = Boolean(
    request.cookies.get(ACCESS_COOKIE_NAME)?.value?.trim() ||
      request.cookies.get(REFRESH_COOKIE_NAME)?.value?.trim() ||
      request.cookies.get(MFA_CHALLENGE_COOKIE_NAME)?.value?.trim(),
  );

  if (hasAuthCookie && secFetchSite !== "same-origin") {
    return { allowed: false, reason: "missing_origin_with_cookie" };
  }

  return { allowed: true };
}

/**
 * @jest-environment node
 */

import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest } from "next/server";

jest.mock("server-only", () => ({}));

import { POST } from "@/app/api/v1/[...path]/route";
import { validateBffCsrf } from "@/lib/server/bff-csrf";

function buildRequest(
  url: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
  } = {},
): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? "POST",
    headers: init.headers,
  });
}

describe("BFF CSRF Origin/Referer validation", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("allows safe methods (GET, HEAD, OPTIONS) even when cross-origin headers are present", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      const req = buildRequest("https://stagingplay.dolynation.app/api/v1/health/live", {
        method,
        headers: {
          origin: "https://attacker.example",
          "sec-fetch-site": "cross-site",
        },
      });
      expect(validateBffCsrf(req)).toEqual({ allowed: true });
    }
  });

  it("allows state-changing methods with matching Origin behind reverse proxy headers", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const req = buildRequest("http://0.0.0.0:3000/api/v1/user/profile", {
        method,
        headers: {
          host: "0.0.0.0:3000",
          "x-forwarded-proto": "https",
          "x-forwarded-host": "stagingplay.dolynation.app",
          origin: "https://stagingplay.dolynation.app",
          "sec-fetch-site": "same-origin",
        },
      });
      expect(validateBffCsrf(req)).toEqual({ allowed: true });
    }
  });

  it("allows state-changing methods when Origin is absent but Referer matches public origin", () => {
    const req = buildRequest("https://stagingplay.dolynation.app/api/v1/user/profile", {
      method: "PATCH",
      headers: {
        referer: "https://stagingplay.dolynation.app/profile?tab=security",
      },
    });
    expect(validateBffCsrf(req)).toEqual({ allowed: true });
  });

  it("rejects cross-origin Origin headers, null Origin, and malformed Origin values", () => {
    const crossOriginReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "POST",
        headers: {
          origin: "https://evil.example",
        },
      },
    );
    expect(validateBffCsrf(crossOriginReq)).toEqual({
      allowed: false,
      reason: "origin_mismatch",
    });

    const nullOriginReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "DELETE",
        headers: {
          origin: "null",
        },
      },
    );
    expect(validateBffCsrf(nullOriginReq)).toEqual({
      allowed: false,
      reason: "null_origin",
    });

    const malformedOriginReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "PUT",
        headers: {
          origin: "not-a-valid-url",
        },
      },
    );
    expect(validateBffCsrf(malformedOriginReq)).toEqual({
      allowed: false,
      reason: "origin_mismatch",
    });
  });

  it("rejects cross-origin Referer when Origin is absent and Sec-Fetch-Site: cross-site", () => {
    const crossRefererReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "POST",
        headers: {
          referer: "https://evil.example/csrf-form",
        },
      },
    );
    expect(validateBffCsrf(crossRefererReq)).toEqual({
      allowed: false,
      reason: "referer_mismatch",
    });

    const crossSiteFetchReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "POST",
        headers: {
          "sec-fetch-site": "cross-site",
          origin: "https://stagingplay.dolynation.app",
        },
      },
    );
    expect(validateBffCsrf(crossSiteFetchReq)).toEqual({
      allowed: false,
      reason: "cross_site_fetch",
    });
  });

  it("rejects cookie-authenticated mutations without Origin/Referer/same-origin while permitting non-cookie server calls", () => {
    const cookieNoOriginReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/auth/logout-all",
      {
        method: "POST",
        headers: {
          cookie: "doly_access_token=dummy-session-cookie",
        },
      },
    );
    expect(validateBffCsrf(cookieNoOriginReq)).toEqual({
      allowed: false,
      reason: "missing_origin_with_cookie",
    });

    const nonCookieServerReq = buildRequest(
      "https://stagingplay.dolynation.app/api/v1/auth/login",
      {
        method: "POST",
      },
    );
    expect(validateBffCsrf(nonCookieServerReq)).toEqual({ allowed: true });
  });

  it("short-circuits POST /api/v1/* with 403 RESOURCE_FORBIDDEN and Vary: Origin before calling upstream fetch", async () => {
    const fetchSpy = jest.fn(async () => new Response("{}", { status: 200 }));
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const maliciousReq = new NextRequest(
      "https://stagingplay.dolynation.app/api/v1/user/profile",
      {
        method: "POST",
        headers: {
          origin: "https://attacker.example",
          cookie: "doly_access_token=dummy",
          "content-type": "application/json",
        },
        body: JSON.stringify({ fullName: "Attacker" }),
      },
    );

    const response = await POST(maliciousReq, {
      params: Promise.resolve({ path: ["user", "profile"] }),
    });

    expect(response.status).toBe(403);
    expect(response.headers.get("vary")).toBe("Origin");
    const payload = (await response.json()) as {
      error?: { code?: string };
    };
    expect(payload.error?.code).toBe("RESOURCE_FORBIDDEN");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactNode } from "react";

import { ActiveSessionsCard } from "@/app/profile/_components/active-sessions-card";
import { ReadingsHistoryTable } from "@/app/readings/_components/readings-history-table";
import { dictionaries, getDictionary } from "@/i18n";
import type { AuthSessionItem, ReadingDto } from "@/lib";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...rest
  }: {
    children: ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const XSS_SCRIPT_PAYLOAD = "<script>window.__xss=1</script>";
const XSS_IMG_PAYLOAD = '<img src=x onerror="window.__xss=2">';
const XSS_SVG_PAYLOAD = '<svg onload="window.__xss=3">';
const XSS_JS_URL_PAYLOAD = "javascript:alert(1)";

describe("XSS rendering protection across UI components", () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).__xss;
  });

  it("escapes active XSS payloads inside ActiveSessionsCard device labels and IPs", () => {
    const sessions: AuthSessionItem[] = [
      {
        id: 101,
        deviceLabel: XSS_SCRIPT_PAYLOAD,
        ipAddress: XSS_IMG_PAYLOAD,
        userAgent: XSS_SVG_PAYLOAD,
        createdAt: "2026-11-28T10:00:00.000Z",
        lastUsedAt: "2026-11-30T08:00:00.000Z",
        expiresAt: "2026-12-30T10:00:00.000Z",
        isCurrent: true,
      },
    ];

    const { container } = render(
      <ActiveSessionsCard
        t={getDictionary("es")}
        locale="es"
        sessions={sessions}
        isRefreshing={false}
        revokingSessionId={null}
        isLoggingOutAll={false}
        onRefresh={async () => {}}
        onRevokeSession={async () => true}
        onLogoutAll={async () => {}}
      />,
    );

    expect(screen.getByText(XSS_SCRIPT_PAYLOAD)).toBeInTheDocument();
    expect(
      screen.getByText((content) => content.includes(XSS_IMG_PAYLOAD)),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("script")).toHaveLength(0);
    expect(container.querySelectorAll("[onerror], [onload]")).toHaveLength(0);
    expect((window as unknown as Record<string, unknown>).__xss).toBeUndefined();
  });

  it("escapes active XSS payloads inside ReadingsHistoryTable titles, categories, and SVG vectors without injecting DOM nodes", () => {
    const xssReadings: ReadingDto[] = [
      {
        id: 501,
        userId: 10,
        title: `${XSS_SCRIPT_PAYLOAD} ${XSS_SVG_PAYLOAD}`,
        description: XSS_JS_URL_PAYLOAD,
        content: "Safe text content for test coverage.",
        category: XSS_IMG_PAYLOAD,
        difficulty: "medium",
        language: "en",
        wordCount: 150,
        status: "pending",
        score: null,
        feedback: null,
        userResponse: null,
        passed: null,
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: null,
        deletedAt: null,
      },
      {
        id: 502,
        userId: 10,
        title: XSS_JS_URL_PAYLOAD,
        description: "Another reading",
        content: "More safe reading content.",
        category: "history",
        difficulty: "easy",
        language: "es",
        wordCount: 120,
        status: "completed",
        score: 95,
        feedback: XSS_IMG_PAYLOAD,
        userResponse: XSS_SCRIPT_PAYLOAD,
        passed: true,
        createdAt: "2026-11-28T10:00:00.000Z",
        updatedAt: "2026-11-28T10:15:00.000Z",
        deletedAt: null,
      },
    ];

    const { container } = render(
      <ReadingsHistoryTable
        t={dictionaries.es}
        locale="es"
        readings={xssReadings}
        totalFilteredCount={2}
        currentPage={1}
        totalPages={1}
        hasActiveFilters={false}
        deletingId={null}
        onPageChange={() => {}}
        onResetFilters={() => {}}
        onDeleteReading={async () => true}
      />,
    );

    expect(
      screen.getAllByText(`${XSS_SCRIPT_PAYLOAD} ${XSS_SVG_PAYLOAD}`).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText((content) =>
        content.includes(XSS_IMG_PAYLOAD.toUpperCase()),
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(XSS_JS_URL_PAYLOAD).length).toBeGreaterThan(0);
    expect(container.querySelectorAll("script")).toHaveLength(0);
    expect(container.querySelectorAll("[onerror], [onload]")).toHaveLength(0);
    expect(container.querySelectorAll("a[href^='javascript:']")).toHaveLength(0);
    expect((window as unknown as Record<string, unknown>).__xss).toBeUndefined();
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, jest } from "@jest/globals";

import { ActiveSessionsCard } from "@/app/profile/_components/active-sessions-card";
import { getDictionary } from "@/i18n";
import type { AuthSessionItem } from "@/lib";

const t = getDictionary("es");

const SESSIONS_FIXTURE: AuthSessionItem[] = [
  {
    id: 1,
    deviceLabel: "Chrome en Linux",
    ipAddress: "127.0.0.1",
    userAgent: "Chrome/126",
    createdAt: "2026-11-28T10:00:00.000Z",
    lastUsedAt: "2026-11-30T08:00:00.000Z",
    expiresAt: "2026-12-30T10:00:00.000Z",
    isCurrent: true,
  },
  {
    id: 2,
    deviceLabel: "Safari en iPhone",
    ipAddress: "203.0.113.10",
    userAgent: "Safari Mobile",
    createdAt: "2026-11-27T10:00:00.000Z",
    lastUsedAt: "2026-11-29T18:30:00.000Z",
    expiresAt: "2026-12-27T10:00:00.000Z",
    isCurrent: false,
  },
];

describe("ActiveSessionsCard", () => {
  it("renders current and remote sessions and invokes revoke and logoutAll handlers", async () => {
    const user = userEvent.setup();
    const onRefresh = jest.fn(async () => {});
    const onRevokeSession = jest.fn<(sessionId: number) => Promise<boolean>>(
      async () => true,
    );
    const onLogoutAll = jest.fn(async () => {});

    render(
      <ActiveSessionsCard
        t={t}
        locale="es"
        sessions={SESSIONS_FIXTURE}
        isRefreshing={false}
        revokingSessionId={null}
        isLoggingOutAll={false}
        onRefresh={onRefresh}
        onRevokeSession={onRevokeSession}
        onLogoutAll={onLogoutAll}
      />,
    );

    const currentRow = screen.getByTestId("session-item-1");
    expect(within(currentRow).getByText("Chrome en Linux")).toBeInTheDocument();
    expect(within(currentRow).getByText("Sesión actual")).toBeInTheDocument();
    expect(within(currentRow).getByText(/127\.0\.0\.1/)).toBeInTheDocument();

    const remoteRow = screen.getByTestId("session-item-2");
    expect(within(remoteRow).getByText("Safari en iPhone")).toBeInTheDocument();
    expect(
      within(remoteRow).getByText(/203\.0\.113\.10/),
    ).toBeInTheDocument();

    await user.click(
      within(remoteRow).getByRole("button", { name: "Revocar acceso" }),
    );
    expect(onRevokeSession).toHaveBeenCalledWith(2);

    await user.click(
      screen.getByRole("button", { name: "Actualizar lista" }),
    );
    expect(onRefresh).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: "Cerrar todos los dispositivos" }),
    );
    expect(onLogoutAll).toHaveBeenCalledTimes(1);
  });
});

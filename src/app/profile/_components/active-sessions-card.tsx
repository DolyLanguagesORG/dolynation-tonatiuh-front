"use client";

import { Badge, Button, Card, Divider, Heading, Icon, Text } from "@/components/ui";
import { type Dictionary, type Locale } from "@/i18n";
import { type AuthSessionItem, getDateLocale } from "@/lib";

export interface ActiveSessionsCardProps {
  t: Dictionary;
  locale: Locale;
  sessions: readonly AuthSessionItem[];
  isRefreshing: boolean;
  revokingSessionId: number | null;
  isLoggingOutAll: boolean;
  onRefresh: () => Promise<void>;
  onRevokeSession: (sessionId: number) => Promise<boolean>;
  onLogoutAll: () => Promise<void>;
}

const MOBILE_DEVICE_PATTERN = /android|ios|iphone|ipad|mobile/i;

function formatSessionTimestamp(
  value: string | null,
  locale: Locale,
): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString(getDateLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Panel de sesiones y dispositivos activos del usuario autenticado (`/profile`)
 * con revocación individual remota y cierre global inmediato.
 */
export function ActiveSessionsCard({
  t,
  locale,
  sessions,
  isRefreshing,
  revokingSessionId,
  isLoggingOutAll,
  onRefresh,
  onRevokeSession,
  onLogoutAll,
}: ActiveSessionsCardProps) {
  const ts = t.profile.security.sessions;

  return (
    <Card
      id="active-sessions"
      padding="lg"
      as="section"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Icon name="monitor" size="md" className="text-heading" />
            <Heading as="h2" variant="subsection">
              {ts.title}
            </Heading>
          </div>
          <Text variant="small" tone="muted">
            {ts.subtitle}
          </Text>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isRefreshing}
            disabled={isLoggingOutAll}
            leftIcon={<Icon name="refresh" size="xs" />}
            onClick={() => {
              void onRefresh();
            }}
          >
            {isRefreshing ? ts.refreshingButton : ts.refreshButton}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isLoggingOutAll}
            leftIcon={<Icon name="log-out" size="xs" />}
            onClick={() => {
              void onLogoutAll();
            }}
          >
            {ts.logoutAllButton}
          </Button>
        </div>
      </div>

      <Divider />

      {sessions.length === 0 ? (
        <Text variant="small" tone="muted">
          {ts.emptyState}
        </Text>
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((session) => {
            const isMobile = MOBILE_DEVICE_PATTERN.test(session.deviceLabel);
            const isRevokingRow = revokingSessionId === session.id;

            return (
              <li
                key={session.id}
                data-testid={`session-item-${session.id}`}
                className="flex flex-col justify-between gap-3 rounded-base border border-default bg-neutral-secondary-soft p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-base border border-default bg-neutral-primary-soft text-heading">
                    <Icon
                      name={isMobile ? "smartphone" : "monitor"}
                      size="md"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-heading">
                        {session.deviceLabel}
                      </span>
                      {session.isCurrent && (
                        <Badge variant="primary">{ts.currentDeviceBadge}</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      {session.ipAddress && (
                        <span className="font-mono">
                          {ts.ipLabel}: {session.ipAddress}
                        </span>
                      )}
                      <span>
                        {ts.lastActiveLabel}:{" "}
                        {formatSessionTimestamp(
                          session.lastUsedAt ?? session.createdAt,
                          locale,
                        )}
                      </span>
                      <span>
                        {ts.createdLabel}:{" "}
                        {formatSessionTimestamp(session.createdAt, locale)}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={isRevokingRow}
                  disabled={
                    isLoggingOutAll ||
                    (revokingSessionId !== null && !isRevokingRow)
                  }
                  onClick={() => {
                    void onRevokeSession(session.id);
                  }}
                  className="shrink-0 self-start sm:self-center"
                >
                  {isRevokingRow ? ts.revokingButton : ts.revokeButton}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

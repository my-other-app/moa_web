"use client";

/**
 * Figma S7 "account menu" (711:11816): 280 wide, opened from the account
 * row. Who (name · role) with what the role reaches; My security (two-factor
 * and sessions in a word); Appearance (Match my device / Light / Dark, a
 * tap moves to the next); Taking new cases (only for an admin on a team:
 * PATCH /admin/teams/me); Sign out.
 */

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@moa/ui";
import { useIsClient } from "@moa/dc";

import { useTeams } from "@/features/teamwork";
import { useSetAway } from "@/features/teamwork/queries";

import { V2_PAGES } from "../nav";
import { useMySessions, useTotp } from "../security/queries";
import { ROLE_NAME, ROLE_REACH, type RoleOrNone } from "../roles";

const THEMES = ["system", "light", "dark"] as const;
const THEME_WORD: Record<(typeof THEMES)[number], string> = { system: "Match my device", light: "Light", dark: "Dark" };

const ROW = "dc-body flex h-10 cursor-pointer items-center gap-2 rounded-none px-4 text-dc-ink outline-none focus:bg-dc-sunken data-[highlighted]:bg-dc-sunken data-[disabled]:opacity-50";

/** "Two-factor on · 2 sessions": only what loaded; a failed read says nothing rather than "off". */
export function securitySummary(totp: { enabled: boolean } | undefined, sessions: unknown[] | undefined): string {
  const parts: string[] = [];
  if (totp) parts.push(totp.enabled ? "Two-factor on" : "Two-factor off");
  if (sessions) parts.push(`${sessions.length} session${sessions.length === 1 ? "" : "s"}`);
  return parts.join(" · ");
}

export function AccountMenu({
  trigger,
  userId,
  name,
  role,
  onSignOut,
  signingOut,
  side = "top",
}: {
  trigger: React.ReactElement;
  userId: number | undefined;
  name: string;
  role: RoleOrNone;
  onSignOut: () => void;
  signingOut?: boolean;
  side?: "top" | "right";
}) {
  const [open, setOpen] = React.useState(false);
  const client = useIsClient();
  const { theme, setTheme } = useTheme();
  const mode = (THEMES as readonly string[]).includes(theme ?? "") ? (theme as (typeof THEMES)[number]) : "system";
  // Small reads, cached; the same queries My security uses.
  const totp = useTotp();
  const sessions = useMySessions();
  const teams = useTeams();
  const setAway = useSetAway();
  const me = userId != null ? teams.data?.flatMap((t) => t.members).find((m) => m.user_id === userId) : undefined;
  const summary = securitySummary(totp.data, sessions.data);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="start" sideOffset={side === "top" ? 14 : 8} alignOffset={side === "top" ? -17 : 0} className="dc w-[280px] overflow-hidden rounded-dc-xl border border-dc-line !bg-dc-bg p-0 text-dc-ink shadow-lg">
        <div className="flex flex-col gap-1 border-b border-dc-line px-4 pt-3.5 pb-[14px]">
          <p className="dc-body-medium truncate text-dc-ink">
            {name} · {ROLE_NAME[role]}
          </p>
          <p className="dc-caption text-dc-text">{ROLE_REACH[role]}</p>
        </div>
        <DropdownMenuItem asChild className={ROW}>
          <Link href={V2_PAGES.security}>
            <span className="flex-1">My security</span>
            {summary ? <span className="dc-caption text-dc-muted">{summary}</span> : null}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={ROW}
          onSelect={(e) => {
            e.preventDefault();
            setTheme(THEMES[(THEMES.indexOf(mode) + 1) % THEMES.length]!);
          }}
        >
          <span className="flex-1">Appearance</span>
          <span className="dc-caption text-dc-muted">{client ? THEME_WORD[mode] : ""}</span>
        </DropdownMenuItem>
        {me ? (
          <DropdownMenuItem
            className={ROW}
            disabled={setAway.isPending}
            onSelect={(e) => {
              e.preventDefault();
              setAway.mutate({ away: !me.away, until: null });
            }}
          >
            <span className="flex-1">Taking new cases</span>
            <span className="dc-caption text-dc-muted">{setAway.isPending ? "Saving…" : me.away ? "Off" : "On"}</span>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          className={ROW}
          disabled={signingOut}
          onSelect={(e) => {
            e.preventDefault();
            onSignOut();
          }}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

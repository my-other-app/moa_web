"use client";

import { useSession } from "@moa/app-kit";
import { roleOf } from "@moa/auth";

import { useOpsMe } from "@/features/ops/queries";
import { useOpenReportCount } from "@/features/reports";
import { useIntegrationsOnServer } from "@/features/integrations";
import { useSpeakersOnServer } from "@/features/speakers";
import { useTeamworkBadge } from "@/features/teamwork";
import { useMailOverview, useMayReadMail } from "@/features/platform-mail";
import { useWhatsAppUnread } from "@/features/platform-whatsapp";
import { useClubs } from "@/features/clubs";
import { useQuery } from "@tanstack/react-query";
import { fetchDisputes } from "@/features/disputes/api";

import { visibleGroups, type V2Group } from "../nav";
import { roleFrom, type RoleOrNone } from "../roles";

/**
 * The signed-in admin's role as the server sees it: GET /admin/ops/me's
 * `role` (the backend's role_of). On a backend without the probe, today's
 * rule (packages/auth roleOf: unset = owner) so nobody is locked out by a
 * probe that can't be read. `null` while the probe is still loading.
 */
export function useAdminRole(): RoleOrNone | null {
  const ops = useOpsMe();
  const { data: user } = useSession();
  if (ops.isPending) return null;
  if (ops.data && "role" in ops.data) return roleFrom(ops.data.role ?? null);
  return user ? (roleOf(user) ?? "viewer") : null;
}

/**
 * What waits in "Needs you", per page, from the counts the API gives today
 * (D5: one aggregate is backend work, G1). Zero = no count shown. Each count
 * is also that page's probe: null on an API without the tool.
 */
export interface NeedsCounts {
  "my-day": number;
  support: number;
  mail: number;
  whatsapp: number;
  flagged: number;
  /** Figma's sub-item counts outside Needs you: applications waiting, open disputes. */
  clubs: number;
  disputes: number;
}

export function useAdminNav(): { role: RoleOrNone | null; groups: V2Group[]; counts: NeedsCounts; needsTotal: number } {
  const role = useAdminRole();
  const ops = useOpsMe().data;
  const teamwork = useTeamworkBadge().data;
  const mayInbox = useMayReadMail() === true;
  const mail = useMailOverview(mayInbox).data;
  const whatsapp = useWhatsAppUnread(mayInbox).data;
  const reports = useOpenReportCount().data ?? 0;
  const speakers = useSpeakersOnServer() === true;
  const integrations = useIntegrationsOnServer() === true;

  const groups = role
    ? visibleGroups({ role, features: ops?.features, probes: { teamwork: Boolean(teamwork), mail: Boolean(mail), whatsapp: Boolean(whatsapp), speakers, integrations } })
    : [];
  const seesDisputes = groups.some((g) => g.items.some((i) => i.id === "disputes"));
  // Same keys as CL1's and M5's own counts, so the pages share the cache.
  const waiting = useClubs({ isVerified: false, sort: "created", order: "desc", offset: 0, limit: 1 }, { enabled: groups.some((g) => g.id === "platform") }).data?.total ?? 0;
  const disputes = useQuery({ queryKey: ["admin", "disputes", { status: "open", offset: 0, limit: 1 }], queryFn: () => fetchDisputes({ status: "open", offset: 0, limit: 1 }), enabled: seesDisputes, staleTime: 60_000 }).data?.total ?? 0;
  const counts: NeedsCounts = {
    "my-day": teamwork ? teamwork.due + teamwork.overdue : 0,
    support: teamwork?.cases ?? 0,
    mail: mail?.unread_total ?? 0,
    whatsapp: whatsapp?.unread_conversations ?? 0,
    flagged: reports,
    clubs: waiting,
    disputes,
  };
  const needs = groups.find((g) => g.id === "needs");
  const needsTotal = needs ? needs.items.reduce((n, i) => n + (counts[i.id as keyof NeedsCounts] ?? 0), 0) : 0;
  return { role, groups, counts, needsTotal };
}

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockIcon } from "lucide-react";
import { Button, FigurePanel } from "@moa/ui";

import { useAccess } from "../queries";
import type { Cap } from "../schemas";

/**
 * Pages a role may not open, by path. Mirrors the server's rules; the server refusing is what holds.
 * `appliesIf`: the rule holds only when the server says so -- one without WhatsApp (its caps don't
 * mention it, `whatsapp_known` false) refuses no role there; the pages say it isn't available yet.
 * `alt`: a second cap that opens the page as well (the /v2 inbox: WhatsApp or Mail).
 */
const RULES: RULES_SHAPE = [
  { test: (p) => p === "/finance" || /^\/events\/\d+\/finance(\/|$)/.test(p), needs: "money", what: "Finance" },
  { test: (p) => /^\/events\/\d+\/payments(\/|$)/.test(p), needs: "money", what: "the event's payments" },
  { test: (p) => p === "/access" || p.startsWith("/access/"), needs: "see_access", what: "Access" },
  { test: (p) => p === "/profile" || p.startsWith("/profile/"), needs: "club_profile", what: "the club profile" },
  { test: (p) => /^\/(followers|threads|announcements|emails|links|website|templates|merchandise)(\/|$)/.test(p), needs: "edit_events", what: "this page" },
  { test: (p) => p === "/whatsapp" || p.startsWith("/whatsapp/"), needs: "whatsapp", what: "WhatsApp", appliesIf: "whatsapp_known" },
  { test: (p) => p === "/mail" || p.startsWith("/mail/"), needs: "mail", what: "Mail", appliesIf: "mail_known" },
  { test: (p) => p === "/contacts" || p.startsWith("/contacts/"), needs: "contacts", what: "the contact book" },
  // Social accounts and an event's Promote tab: owners, admins and editors (door staff have no posts to write).
  { test: (p) => p === "/settings/social" || p.startsWith("/settings/social/") || /^\/events\/\d+\/promote(\/|$)/.test(p), needs: "edit_events", what: "social posting" },
  // Codes can make a ticket free: not for door staff (the rail already leaves the link out).
  { test: (p) => p === "/discount-codes" || p.startsWith("/discount-codes/"), needs: "edit_events", what: "discount codes" },
  // API keys, webhooks and partner apps: the club's owner and admins.
  { test: (p) => p === "/settings/integrations" || p.startsWith("/settings/integrations/"), needs: "integrations", what: "integrations" },
  // The redesign (/v2): the same rules on its own addresses.
  ...V2_RULES(),
];

/** /v2's pages, mapped to the caps their current pages need. */
function V2_RULES(): RULES_SHAPE {
  const at = (base: string) => (p: string) => p === `/v2${base}` || p.startsWith(`/v2${base}/`);
  return [
    { test: (p) => /^\/v2\/events\/\d+\/closeout\/money(\/|$)/.test(p), needs: "money", what: "the event’s money" },
    { test: at("/events/new"), needs: "edit_events", what: "a new event" },
    { test: (p) => p === "/v2/people", needs: "edit_events", what: "the club’s followers" },
    { test: at("/people/speakers"), needs: "speakers", what: "the club’s speakers" },
    { test: at("/people/past"), needs: "contacts", what: "the contact book" },
    { test: at("/people/partners"), needs: "club_profile", what: "the club’s partners" },
    { test: at("/posts"), needs: "edit_events", what: "posts and templates" },
    { test: at("/grow"), needs: "edit_events", what: "Grow" },
    { test: at("/inbox"), needs: "whatsapp", alt: "mail", what: "the inbox" },
    { test: at("/settings/people"), needs: "see_access", what: "the club’s team" },
    { test: at("/settings/integrations"), needs: "integrations", what: "integrations" },
    { test: at("/settings/ai"), needs: "connected_apps", what: "the club’s AI assistants" },
  ];
}
type RULES_SHAPE = { test: (path: string) => boolean; needs: Cap; alt?: Cap; what: string; appliesIf?: Cap }[];

export function blockedBy(path: string, can: Partial<Record<Cap, boolean>>) {
  return RULES.find((r) => r.test(path) && !can[r.needs] && !(r.alt && can[r.alt]) && !(r.appliesIf && can[r.appliesIf] === false)) ?? null;
}

/** Wraps every dashboard page: a page the signed-in role cannot use says so instead of failing request by request. */
export function RouteGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const access = useAccess();
  const rule = blockedBy(pathname, access.can);
  if (!rule) return <>{children}</>;
  return (
    <FigurePanel className="mx-auto mt-10 flex max-w-[520px] flex-col items-start gap-3 p-6">
      <span className="bg-sunken text-ink-2 grid size-10 place-items-center rounded-xl">
        <LockIcon className="size-4" />
      </span>
      <h2 className="text-ink m-0 text-[18px] font-semibold tracking-[-0.01em]">
        Your role can&apos;t open {rule.what}
      </h2>
      <p className="text-ink-2 m-0 text-[13px] leading-[1.55]">
        You&apos;re signed in as {access.roleLabel.toLowerCase()}. Ask the club&apos;s owner if you need it.
      </p>
      <Button variant="secondary" asChild>
        <Link href="/">Back to the dashboard</Link>
      </Button>
    </FigurePanel>
  );
}

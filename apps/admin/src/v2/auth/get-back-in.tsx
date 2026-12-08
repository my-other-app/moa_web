"use client";

/**
 * A0.5 "Get back into your account" (713:12183): three cases.
 * - Forgot my password: waits on backend. /auth/password/forgot only sends
 *   codes to app accounts (and a code, not Figma's link), so the button is
 *   drawn disabled with the reason rather than pretending to send.
 * - Lost my phone: a backup code on the sign-in page (works today).
 * - Lost both (owner decision, 8 Dec): another owner resets two-factor
 *   after their own step-up, with a reason; it is logged. Waits on the
 *   backend reset (G21), so the button stays disabled.
 */

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { DcButton } from "@moa/dc";

import { V2_PAGES } from "../nav";
import { AuthCard, AuthLink } from "./auth-card";

function Case({ title, body, action, note }: { title: string; body: string; action: React.ReactNode; note?: string }) {
  return (
    <div className="flex w-full flex-col gap-2.5 rounded-xl border border-dc-line p-3.5">
      <div className="flex flex-col gap-1">
        <p className="dc-body-medium text-dc-ink">{title}</p>
        <p className="dc-small text-dc-text">{body}</p>
      </div>
      <div className="flex items-center gap-2">{action}</div>
      {note ? <p className="dc-caption text-dc-muted">{note}</p> : null}
    </div>
  );
}

export function GetBackIn() {
  const search = useSearchParams();
  const email = search.get("email")?.trim() ?? "";
  const backup = `${V2_PAGES.login}?backup=1`;
  return (
    <AuthCard title="Get back into your account" body="Pick what happened. We never reset two-factor by email alone.">
      <Case
        title="Forgot my password"
        body={email ? `We’ll send a reset link to ${email}. You’ll still need your two-factor code.` : "We’ll send a reset link to your admin email. You’ll still need your two-factor code."}
        action={
          <DcButton size="sm" disabled>
            Send link
          </DcButton>
        }
        note="Not available yet. Ask an owner to send you a new invite in the meantime."
      />
      <Case
        title="Lost my phone"
        body="Sign in with your password and one of your backup codes, then set up two-factor again."
        action={
          <DcButton size="sm" href={backup}>
            Use a backup code
          </DcButton>
        }
      />
      <Case
        title="Lost both"
        body="Another owner checks it’s you, confirms with their own code, and resets your two-factor. It’s logged with their reason."
        action={
          <DcButton size="sm" disabled>
            Ask an owner
          </DcButton>
        }
        note="Not available yet. Contact an owner directly."
      />
      <AuthLink href={V2_PAGES.login}>Back to sign in</AuthLink>
    </AuthCard>
  );
}

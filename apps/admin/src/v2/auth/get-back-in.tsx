"use client";

/**
 * A0.5 "Get back into your account" (713:12183): three cases.
 * - Forgot my password: POST /admin/password/forgot (backend batch 2, waits
 *   on deploy). The answer is the same whether or not the address is an
 *   admin's, so the card says "if", never "sent to your account".
 * - Lost my phone: a backup code on the sign-in page (works today).
 * - Lost both (owner decision, 8 Dec): another owner resets two-factor
 *   after their own step-up, with a reason; it is logged (POST
 *   /admin/admins/{id}/reset-two-factor, backend batch 2). Nothing to press
 *   here: the person is locked out, so the card says whom to ask.
 */

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { DcButton } from "@moa/dc";

import { V2_PAGES } from "../nav";
import { AdminTextField } from "../ui/field";
import { AuthCard, AuthLink, AuthNotice } from "./auth-card";
import { emailLooksOk, useSendResetLink } from "./password-reset";

function Case({ title, body, action, note }: { title: string; body: string; action: React.ReactNode; note?: React.ReactNode }) {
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
  const [email, setEmail] = React.useState(search.get("email")?.trim() ?? "");
  const send = useSendResetLink();
  const backup = `${V2_PAGES.login}?backup=1`;
  return (
    <AuthCard title="Get back into your account" body="Pick what happened. We never reset two-factor by email alone.">
      <Case
        title="Forgot my password"
        body="We’ll email a link to set a new one. It works once, for 30 minutes. You’ll still need your two-factor code."
        action={
          <form
            className="flex w-full items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (emailLooksOk(email) && !send.isPending) send.mutate(email);
            }}
          >
            <AdminTextField label="Admin email" type="email" value={email} onChange={setEmail} autoComplete="email" disabled={send.isPending} />
            <DcButton size="sm" type="submit" disabled={!emailLooksOk(email) || send.isPending}>
              {send.isPending ? "Sending…" : "Send link"}
            </DcButton>
          </form>
        }
        note={
          send.isSuccess ? (
            `If ${email.trim()} is an admin account, a link is on its way. Check spam too.`
          ) : send.isError ? (
            <AuthNotice>{send.error instanceof Error && send.error.message ? send.error.message : "Couldn’t send. Try again in a minute."}</AuthNotice>
          ) : undefined
        }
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
        action={null}
        note="Contact an owner directly: they reset it from Admins & roles. Then sign in with your password and set up two-factor again."
      />
      <AuthLink href={V2_PAGES.login}>Back to sign in</AuthLink>
    </AuthCard>
  );
}

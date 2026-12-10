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

/** One of Figma's three option rows: title + caption on the left (wrapping), one button on the right. */
function Case({ title, body, action, children }: { title: string; body: string; action: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-3 rounded-xl border border-dc-line p-3.5">
      <div className="flex min-h-[54px] items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="dc-body-medium text-dc-ink">{title}</p>
          <p className="dc-caption text-dc-text">{body}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function GetBackIn() {
  const search = useSearchParams();
  // Sign-in passes the address it was given (?email=); without one, Send link asks for it first.
  const known = search.get("email")?.trim() ?? "";
  const [email, setEmail] = React.useState(known);
  const [asking, setAsking] = React.useState(false);
  const [askOwner, setAskOwner] = React.useState(false);
  const send = useSendResetLink();
  const backup = `${V2_PAGES.login}?backup=1`;
  const sendNow = () => {
    if (emailLooksOk(email) && !send.isPending) send.mutate(email.trim());
    else setAsking(true);
  };
  return (
    <AuthCard title="Get back into your account" body="Pick what happened. We never reset two-factor by email alone.">
      <Case
        title="Forgot my password"
        body={known ? `We email a reset link to ${known}` : "We email a reset link to your admin address"}
        action={
          <DcButton size="sm" onClick={sendNow} disabled={send.isPending}>
            {send.isPending ? "Sending…" : "Send link"}
          </DcButton>
        }
      >
        {asking && !known && !send.isSuccess ? (
          <form
            noValidate
            className="flex w-full items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendNow();
            }}
          >
            <AdminTextField label="Admin email" type="email" value={email} onChange={setEmail} autoComplete="email" disabled={send.isPending} autoFocus />
            <DcButton size="sm" type="submit" tone="accent" disabled={send.isPending}>
              Send
            </DcButton>
          </form>
        ) : null}
        {send.isSuccess ? (
          <p className="dc-caption text-dc-muted">{`If ${email.trim()} is an admin account, a link is on its way. It works once, for 30 minutes. Check spam too.`}</p>
        ) : send.isError ? (
          <AuthNotice>{send.error instanceof Error && send.error.message ? send.error.message : "Couldn’t send. Try again in a minute."}</AuthNotice>
        ) : null}
      </Case>
      <Case
        title="Lost my phone"
        body="Sign in with one of your 10 backup codes"
        action={
          <DcButton size="sm" href={backup}>
            Use a backup code
          </DcButton>
        }
      />
      <Case
        title="Lost both"
        body="Another owner turns off your two-factor after checking it’s you"
        action={
          <DcButton size="sm" onClick={() => setAskOwner((v) => !v)} aria-expanded={askOwner}>
            Ask an owner
          </DcButton>
        }
      >
        {askOwner ? (
          <p className="dc-caption text-dc-muted">
            Contact an owner directly: they reset it from Admins &amp; roles, confirmed with their own code and logged with their reason. Then sign in with your password and set up two-factor
            again.
          </p>
        ) : null}
      </Case>
      <AuthLink href={V2_PAGES.login}>Back to sign in</AuthLink>
    </AuthCard>
  );
}

"use client";

/** A0.2 "Enter your 6-digit code": six boxes, or a backup code ("No phone? Use a backup code instead"). */

import * as React from "react";
import { DcButton, DcCheckbox } from "@moa/dc";

import { AdminTextField } from "../ui/field";
import { AuthCard, AuthLink, AuthNotice } from "./auth-card";
import { CODE_LENGTH, CodeBoxes } from "./code-boxes";
import { TRUST_DEVICE, type useSignIn } from "./use-sign-in";

/**
 * Today's codes are "1a2b-3c4d-5e6f-7a8b", but codes from the older format
 * still work until replaced, so only an obviously short entry is held back;
 * the server is the judge.
 */
export function backupCodeOk(v: string): boolean {
  const s = v.trim().replace(/\s+/g, "");
  return s.length >= 8 && s.length <= 40;
}

export function CodeStep({ flow, email, password }: { flow: ReturnType<typeof useSignIn>; email: string; password: string }) {
  const [code, setCode] = React.useState("");
  const [trust, setTrust] = React.useState(false);
  const [short, setShort] = React.useState(false);
  const backup = flow.mode === "backup";
  const value = backup ? code.trim().replace(/\s+/g, "") : code;
  const ready = backup ? backupCodeOk(code) : code.length === CODE_LENGTH;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (flow.busy) return;
    // Figma draws Verify enabled: an unfinished code is said, not greyed out.
    if (!ready) {
      setShort(true);
      return;
    }
    if (flow.second.via === "google") void flow.withGoogle(flow.second.credential, value, trust);
    else void flow.withPassword(email.trim(), password, value, trust);
  }

  return (
    <AuthCard
      title={backup ? "Enter a backup code" : "Enter your 6-digit code"}
      body={backup ? `One of the codes you saved when you turned on two-factor. Signing in as ${flow.who}.` : `Open your authenticator app. Signing in as ${flow.who}.`}
    >
      <form noValidate onSubmit={submit} className="flex w-full flex-col gap-4">
        {backup ? (
          <AdminTextField label="Backup code" value={code} onChange={setCode} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="1a2b-3c4d-5e6f-7a8b" disabled={flow.busy} autoFocus inputClassName="dc-mono tracking-[0.08em]" />
        ) : (
          <CodeBoxes value={code} onChange={setCode} disabled={flow.busy} autoFocus />
        )}
        {TRUST_DEVICE ? (
          <label className="dc-small flex items-center gap-2 text-dc-ink">
            <DcCheckbox checked={trust} onChange={(e) => setTrust(e.target.checked)} disabled={flow.busy} />
            Trust this computer for 30 days
          </label>
        ) : null}
        {flow.problem ? <AuthNotice tone={flow.problem.tone}>{flow.problem.text}</AuthNotice> : short && !ready ? <AuthNotice tone="bad">{backup ? "That isn’t a whole backup code yet." : "Type all 6 digits."}</AuthNotice> : null}
        <DcButton type="submit" tone="accent" className="w-full" disabled={flow.busy}>
          {flow.busy ? "Checking…" : "Verify"}
        </DcButton>
      </form>
      <AuthLink
        onClick={() => {
          setCode("");
          flow.setMode(backup ? "app" : "backup");
        }}
      >
        {backup ? "Use the code from your app instead" : "No phone? Use a backup code instead"}
      </AuthLink>
    </AuthCard>
  );
}

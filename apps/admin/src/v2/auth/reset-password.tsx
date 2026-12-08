"use client";

/**
 * Set a new password from the emailed link (/reset-password?token=, backend
 * batch 2). The link is checked first (30 minutes, once); the new password
 * is 12+ characters; every session and trusted computer ends, and sign-in
 * still asks for two-factor.
 */

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@moa/api";
import { DcButton } from "@moa/dc";

import { V2_PAGES } from "../nav";
import { MIN_ADMIN_PASSWORD } from "../security/queries";
import { AdminTextField } from "../ui/field";
import { AuthCard, AuthLink, AuthNotice } from "./auth-card";
import { useResetLink, useResetPassword } from "./password-reset";

export function resetProblem(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.errorCode === "WEAK_PASSWORD") return `Use at least ${MIN_ADMIN_PASSWORD} characters.`;
    if (error.errorCode === "LINK_INVALID" || error.status === 410) return "This link has expired or was already used. Ask for a new one.";
    if (error.message) return error.message;
  }
  return "That didn’t work. Try again.";
}

export function ResetPassword() {
  const router = useRouter();
  const token = useSearchParams().get("token")?.trim() ?? "";
  const link = useResetLink(token);
  const reset = useResetPassword();
  const [password, setPassword] = React.useState("");
  const [again, setAgain] = React.useState("");
  const [problem, setProblem] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const forgot = V2_PAGES.getBackIn;

  if (!token || link.isError || link.data?.valid === false) {
    return (
      <AuthCard title="Set a new password">
        <AuthNotice tone="warn">{!token ? "This link is missing its code. Open the link from the email again." : link.error ? resetProblem(link.error) : "This link has expired or was already used. Ask for a new one."}</AuthNotice>
        <AuthLink href={forgot}>Send a new link</AuthLink>
      </AuthCard>
    );
  }
  if (!link.data) return <AuthCard title="Set a new password" body="Checking your link…" />;
  if (done) {
    return (
      <AuthCard title="Password changed" body="You’re signed out everywhere. Sign in with the new password and your two-factor code.">
        <DcButton tone="accent" className="w-full" onClick={() => router.replace(V2_PAGES.login)}>
          Sign in
        </DcButton>
      </AuthCard>
    );
  }

  const short = password.length > 0 && password.length < MIN_ADMIN_PASSWORD;
  const differs = again.length > 0 && again !== password;
  const ready = password.length >= MIN_ADMIN_PASSWORD && again === password;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || reset.isPending) return;
    setProblem(null);
    try {
      await reset.mutateAsync({ token, password });
      setDone(true);
    } catch (err) {
      setProblem(resetProblem(err));
    }
  }

  return (
    <AuthCard title="Set a new password" body="This signs you out everywhere. You’ll still need your two-factor code.">
      <form noValidate onSubmit={submit} className="flex w-full flex-col gap-4">
        <AdminTextField label="New password" type="password" value={password} onChange={setPassword} autoComplete="new-password" autoFocus disabled={reset.isPending} error={short ? `At least ${MIN_ADMIN_PASSWORD} characters` : null} hint={`At least ${MIN_ADMIN_PASSWORD} characters`} />
        <AdminTextField label="Type it again" type="password" value={again} onChange={setAgain} autoComplete="new-password" disabled={reset.isPending} error={differs ? "The two don’t match" : null} />
        {problem ? <AuthNotice>{problem}</AuthNotice> : null}
        <DcButton type="submit" tone="accent" className="w-full" disabled={!ready || reset.isPending}>
          {reset.isPending ? "Saving…" : "Set password"}
        </DcButton>
      </form>
      <AuthLink href={V2_PAGES.login}>Back to sign in</AuthLink>
    </AuthCard>
  );
}

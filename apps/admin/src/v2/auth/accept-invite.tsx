"use client";

/**
 * A0.4 "Accept invite" (713:12153). GET /admin/invites/check names the email
 * and role; POST /admin/invites/accept {token, password} sets the password;
 * then a sign-in with both and on to A0.3. Backend batch 2 (waits on
 * deploy): the check names the inviter (`invited_by_name`) and the accept
 * takes the person's name (`full_name`); both are drawn only when the
 * server sends/accepts them. The rule is 12 characters (owner decision).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ApiError } from "@moa/api";
import { useLogin } from "@moa/app-kit";
import { DcButton } from "@moa/dc";

import { acceptInvite, checkInvite } from "@/features/admins";
import { V2, V2_PAGES } from "../nav";
import { ROLE_NAME, ROLE_REACH, roleFrom } from "../roles";
import { MIN_ADMIN_PASSWORD } from "../security/queries";
import { AdminTextField } from "../ui/field";
import { AuthCard, AuthLink, AuthNotice } from "./auth-card";

const DEAD: Record<string, string> = {
  INVITE_USED: "This invite has already been used. Sign in with the password you chose.",
  INVITE_EXPIRED: "This invite has expired. Ask an owner to send a new one.",
  INVITE_INVALID: "This invite link isn’t valid. Check you copied all of it, or ask an owner for a new one.",
};

export function inviteProblem(error: unknown): string {
  if (error instanceof ApiError && error.errorCode && DEAD[error.errorCode]) return DEAD[error.errorCode]!;
  if (error instanceof ApiError && error.status === 404) return DEAD.INVITE_INVALID!;
  return error instanceof Error ? error.message : "This invite couldn’t be checked. Try again.";
}

/** "Thu 10 Dec" in the viewer's zone; null when absent or unreadable. */
export function inviteExpiry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

export function AcceptInviteV2({ token }: { token: string | null }) {
  const router = useRouter();
  const check = useQuery({ queryKey: ["v2", "invite", token], queryFn: () => checkInvite(token!), enabled: Boolean(token), retry: false });
  const login = useLogin();
  const accept = useMutation({ mutationFn: (password: string) => acceptInvite(token!, password, name) });
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState<string>("");
  const [named, setNamed] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [tried, setTried] = React.useState(false);
  const busy = accept.isPending || login.isPending;

  if (!token) return <Dead text={DEAD.INVITE_INVALID!} />;
  if (check.isError) return <Dead text={inviteProblem(check.error)} />;
  if (!check.data) {
    return (
      <AuthCard title="Accept invite">
        <div role="status" aria-label="Loading" className="h-40 w-full animate-pulse rounded-xl bg-dc-sunken" />
      </AuthCard>
    );
  }

  const invite = check.data;
  if (!named && invite.full_name) {
    setNamed(true);
    setName(invite.full_name);
  }
  const role = roleFrom(invite.role);
  const expires = inviteExpiry(invite.expires_at);
  // Figma draws Accept lit before anything is typed; a short password says so once tried.
  const short = (tried || password.length > 0) && password.length < MIN_ADMIN_PASSWORD;
  const ready = password.length >= MIN_ADMIN_PASSWORD;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!ready) return setTried(true);
    setProblem(null);
    try {
      await accept.mutateAsync(password);
    } catch (err) {
      return setProblem(inviteProblem(err));
    }
    try {
      await login.mutateAsync({ username: invite.email, password });
      router.replace(V2_PAGES.setup2fa);
      router.refresh();
    } catch {
      // Two-factor already on (an older account) or a hiccup: the password is set, so sign in.
      router.replace(`${V2_PAGES.login}?next=${encodeURIComponent(V2)}`);
    }
  }

  return (
    <AuthCard
      title="You’re invited to MyOtherApp Admin"
      body={`${invite.invited_by_name ? `${invite.invited_by_name} added you` : "You’ve been added"} as ${ROLE_NAME[role]}. ${ROLE_REACH[role]}`}
    >
      <form noValidate onSubmit={submit} className="flex w-full flex-col gap-4">
        <AdminTextField label="Email" value={invite.email} onChange={() => undefined} disabled hint="From the invite · can’t be changed" />
        <AdminTextField label="Your name" value={name} onChange={setName} autoComplete="name" disabled={busy} />
        <AdminTextField
          label="Choose a password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          disabled={busy}
          error={short ? `At least ${MIN_ADMIN_PASSWORD} characters` : null}
          hint={`At least ${MIN_ADMIN_PASSWORD} characters`}
        />
        {problem ? <AuthNotice>{problem}</AuthNotice> : null}
        <DcButton type="submit" tone="accent" className="w-full" disabled={busy}>
          {busy ? "Setting up…" : "Accept and continue"}
        </DcButton>
      </form>
      <p className="dc-caption w-full text-dc-muted">
        Next you’ll turn on two-factor.{expires ? ` This invite expires ${expires}.` : ""}
      </p>
    </AuthCard>
  );
}

function Dead({ text }: { text: string }) {
  return (
    <AuthCard title="Accept invite">
      <AuthNotice tone="warn">{text}</AuthNotice>
      <AuthLink href={V2_PAGES.login}>Back to sign in</AuthLink>
    </AuthCard>
  );
}

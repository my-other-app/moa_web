"use client";

/** A0.1 Sign in (713:12057) and A0.2 Two-factor code (713:12092): one flow. */

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext } from "@moa/app-kit";
import { DcButton } from "@moa/dc";

import { V2, V2_PAGES } from "../nav";
import { AdminTextField } from "../ui/field";
import { AuthCard, AuthLink, AuthNotice } from "./auth-card";
import { CodeStep } from "./code-step";
import { GoogleButton, useGoogleShown } from "./google-button";
import { useSignIn } from "./use-sign-in";

export function SignIn({ googleStandIn = false }: { /** The pixel preview: Figma's App Button where Google's own (GSI) button goes. */ googleStandIn?: boolean } = {}) {
  const router = useRouter();
  const search = useSearchParams();
  const forbidden = search.get("error") === "forbidden";
  const flow = useSignIn(() => {
    router.replace(safeNext(search.get("next"), V2));
    router.refresh();
  }, search.get("backup") === "1" ? "backup" : "app");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const googleShown = useGoogleShown();
  const [googleFailed, setGoogleFailed] = React.useState(false);

  if (flow.step === "code") return <CodeStep flow={flow} email={email} password={password} />;

  const ready = email.trim().length > 0 && password.length > 0;
  const getBackIn = `${V2_PAGES.getBackIn}${email.includes("@") ? `?email=${encodeURIComponent(email.trim())}` : ""}`;

  return (
    <AuthCard title="Sign in" body="Use your work Google account or your admin email.">
      {forbidden ? <AuthNotice tone="warn">That account isn’t a platform admin. Sign in with an admin account.</AuthNotice> : null}
      {googleStandIn ? (
        <>
          <DcButton className="w-full">Continue with Google</DcButton>
          <p className="dc-caption w-full text-center text-dc-muted">or</p>
        </>
      ) : googleShown && !googleFailed ? (
        <>
          <GoogleButton busy={flow.busy} onCredential={(c) => void flow.withGoogle(c)} onFailed={() => setGoogleFailed(true)} />
          <p className="dc-caption w-full text-center text-dc-muted">or</p>
        </>
      ) : null}
      <form
        noValidate
        className="flex w-full flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !flow.busy) void flow.withPassword(email.trim(), password);
        }}
      >
        <AdminTextField label="Email" value={email} onChange={setEmail} autoComplete="username" autoCapitalize="off" spellCheck={false} disabled={flow.busy} autoFocus />
        <AdminTextField label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" disabled={flow.busy} />
        {flow.problem ? <AuthNotice tone={flow.problem.tone}>{flow.problem.text}</AuthNotice> : null}
        <DcButton type="submit" tone="accent" className="w-full" disabled={!ready || flow.busy}>
          {flow.busy ? "Signing in…" : "Sign in"}
        </DcButton>
      </form>
      <AuthLink href={getBackIn}>Forgot password or lost your phone? Get back in</AuthLink>
    </AuthCard>
  );
}

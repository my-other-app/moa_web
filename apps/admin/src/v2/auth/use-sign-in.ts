"use client";

/**
 * A0.1 → A0.2: the password (or Google) first; only when the server answers
 * TOTP_REQUIRED, the code step. Backup codes go in the same `totp_code`
 * field. The same rules and words as today's LoginForm (app-kit).
 *
 * "Trust this computer for 30 days" (O4: yes; backend batch 2, waits on
 * deploy): `trust_device` goes with the code on /auth/token and
 * /auth/google/dashboard. The server sets an httpOnly cookie (path
 * /api/v1/auth, re-rooted by the gateway) and skips the code step on this
 * computer for 30 days. An older server ignores the field.
 */

import * as React from "react";
import { ApiError } from "@moa/api";
import { credentialEmail, googleCredentialExpired, markGoogleSignInMissing, useGoogleLogin, useLogin } from "@moa/app-kit";

export const TRUST_DEVICE = true;

export type Step = "password" | "code";
export type CodeMode = "app" | "backup";
type Second = { via: "password" } | { via: "google"; credential: string };

export function useSignIn(onDone: () => void, initialMode: CodeMode = "app") {
  const login = useLogin();
  const google = useGoogleLogin();
  const [step, setStep] = React.useState<Step>("password");
  const [mode, setMode] = React.useState<CodeMode>(initialMode);
  const [second, setSecond] = React.useState<Second>({ via: "password" });
  const [who, setWho] = React.useState("");
  const [problem, setProblem] = React.useState<{ tone: "bad" | "warn"; text: string } | null>(null);
  const busy = login.isPending || google.isPending;

  function refuse(error: unknown) {
    if (!(error instanceof ApiError)) return setProblem({ tone: "bad", text: "Couldn’t sign in. Try again." });
    const warn = error.errorCode === "LOGIN_LOCKED" || error.status === 429;
    if (error.errorCode === "GOOGLE_NO_ACCOUNT") return setProblem({ tone: "bad", text: "No admin account uses this Google account." });
    setProblem({ tone: warn ? "warn" : "bad", text: error.message });
  }

  async function withPassword(username: string, password: string, code?: string, trust = false) {
    setProblem(null);
    try {
      await login.mutateAsync({ username, password, ...(code ? { totp_code: code, trust_device: trust } : {}) });
      onDone();
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === "TOTP_REQUIRED") {
        setWho(username.trim());
        setSecond({ via: "password" });
        setStep("code");
        return;
      }
      refuse(e);
    }
  }

  async function withGoogle(credential: string, code?: string, trust = false) {
    setProblem(null);
    if (code !== undefined && googleCredentialExpired(credential)) {
      setStep("password");
      return setProblem({ tone: "warn", text: "Your Google sign-in timed out. Continue with Google again." });
    }
    try {
      const tokens = await google.mutateAsync({ idToken: credential, scope: "admin", totpCode: code, trustDevice: trust });
      if (tokens === null) {
        markGoogleSignInMissing();
        return setProblem({ tone: "warn", text: "Sign-in with Google isn’t available yet. Use your email and password." });
      }
      onDone();
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === "TOTP_REQUIRED") {
        setWho(credentialEmail(credential) ?? "your Google account");
        setSecond({ via: "google", credential });
        setStep("code");
        return;
      }
      refuse(e);
    }
  }

  const back = () => {
    setStep("password");
    setSecond({ via: "password" });
    setProblem(null);
  };

  return { step, mode, setMode, second, who, problem, busy, withPassword, withGoogle, back };
}

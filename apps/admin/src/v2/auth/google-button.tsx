"use client";

/**
 * "Continue with Google" (A0.1). Google's own button (GSI), drawn as wide as
 * the card in the outline style; its branding rules don't allow our App
 * Button in its place (logged as a pixel exception). Nothing shows when the
 * build has no client id, the script can't load, or the API lacks the route.
 */

import * as React from "react";
import { googleClientId, googleSignInMissing, renderGoogleButton, setCredentialHandler, subscribeGoogleSignInMissing } from "@moa/app-kit";

const never = () => false;
const noSubscribe = () => () => undefined;
const hasClientId = () => Boolean(googleClientId());

export function useGoogleShown(): boolean {
  const missing = React.useSyncExternalStore(subscribeGoogleSignInMissing, googleSignInMissing, never);
  const id = React.useSyncExternalStore(noSubscribe, hasClientId, never);
  return id && !missing;
}

export function GoogleButton({ onCredential, busy, onFailed }: { onCredential: (credential: string) => void; busy: boolean; onFailed: () => void }) {
  const slot = React.useRef<HTMLDivElement>(null);
  const latest = React.useRef({ onCredential, onFailed });
  React.useEffect(() => {
    latest.current = { onCredential, onFailed };
  });
  React.useEffect(() => {
    const el = slot.current;
    if (!el) return undefined;
    setCredentialHandler((c) => latest.current.onCredential(c));
    const width = Math.min(400, el.parentElement?.clientWidth || 356);
    const dark = document.documentElement.classList.contains("dark");
    renderGoogleButton(el, { width, theme: dark ? "filled_black" : "outline" }).catch(() => latest.current.onFailed());
    return () => setCredentialHandler(null);
  }, []);
  return (
    <div className="flex min-h-9 w-full justify-center" aria-busy={busy}>
      <div ref={slot} className={busy ? "pointer-events-none opacity-60" : undefined} />
    </div>
  );
}

"use client";

/**
 * SEC1 "My security" (726:23729): the admin's own sign-in.
 *
 *   main column (flex) · Two-factor panel, Password panel
 *   side (420)        · Signed in on: one row per session, Sign out each,
 *                       and "Sign out everywhere" (this device too)
 *
 * Fixes from the UI audit: two-factor never reads "Off" when its status
 * fails to load (the panel shows X2's error instead), and each session's
 * Sign out has its own pending state.
 *
 * Backend batch 2 (waits on deploy): the date two-factor was turned on and
 * when the password last changed (null for accounts unchanged since: no
 * line then), and the computers trusted for 30 days, each with Forget.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@moa/app-kit";
import { DcButton, DcTag } from "@moa/dc";

import { useOpsMe } from "@/features/ops/queries";

import { V2_PAGES } from "../nav";
import { CodesDialog } from "../security/codes";
import {
  RECOVERY_CODE_COUNT,
  dayOf,
  seenWhen,
  sessionMeta,
  useForgetDevice,
  useTrustedDevices,
  useMySessions,
  useNewRecoveryCodes,
  useSignOutEverywhere,
  useSignOutSession,
  useTotp,
  useTurnOffTotp,
} from "../security/queries";
import { AdminConfirm, type ConfirmSpec } from "../ui/confirm";
import { AdminPageHeader } from "../ui/page-header";
import { dangerButton } from "../ui/role-limit";
import { Section, SectionRow } from "../ui/section";
import { ChangePasswordDialog } from "../security/change-password";

const codeField: ConfirmSpec["field"] = {
  label: "Code from your authenticator app",
  placeholder: "123456",
  inputMode: "numeric",
  autoComplete: "one-time-code",
  valid: (v) => /^\d{6}$/.test(v.replace(/\s/g, "")),
};

function TwoFactorPanel() {
  const totp = useTotp();
  const ops = useOpsMe().data;
  const required = Boolean(ops?.two_factor?.required);
  const newCodes = useNewRecoveryCodes();
  const turnOff = useTurnOffTotp();
  const [asking, setAsking] = React.useState<"codes" | "off" | null>(null);
  const [codes, setCodes] = React.useState<string[] | null>(null);

  return (
    <Section eyebrow="Two-factor" query={totp} what="Your two-factor status" rows={3}>
      {(t) => (
        <>
          <SectionRow title="Authenticator app" meta={[t.enabled && dayOf(t.two_factor_enabled_at) ? `Turned on ${dayOf(t.two_factor_enabled_at)}` : null, required ? "required for every admin" : null].filter(Boolean).join(" · ").replace(/^r/, "R") || undefined}>
            {t.enabled ? (
              <DcTag tone="good">On</DcTag>
            ) : (
              <>
                <DcTag tone="warn">Off</DcTag>
                <DcButton size="sm" tone="accent" href={V2_PAGES.setup2fa}>
                  Turn on
                </DcButton>
              </>
            )}
          </SectionRow>
          {t.enabled ? (
            <>
              <SectionRow title="Backup codes" meta={`${t.recovery_codes_remaining} of ${RECOVERY_CODE_COUNT} left`}>
                <DcButton size="sm" tone="ghost" onClick={() => setAsking("codes")}>
                  Make new codes
                </DcButton>
              </SectionRow>
              <SectionRow title="Turn off two-factor" meta={required ? "You’d be signed out until you set it up again" : "Sign-in would ask for your password only"}>
                <DcButton size="sm" tone="ghost" disabled={required} title={required ? "Two-factor is required for every admin" : undefined} className="disabled:opacity-45" onClick={() => setAsking("off")}>
                  Turn off…
                </DcButton>
              </SectionRow>
            </>
          ) : null}
          <AdminConfirm
            open={asking === "codes"}
            onOpenChange={(v) => setAsking(v ? "codes" : null)}
            spec={{ title: "Make new backup codes", body: `You get ${RECOVERY_CODE_COUNT} new codes. Every code you have now stops working.`, confirmLabel: "Make new codes", field: codeField }}
            onConfirm={async ({ field }) => setCodes(await newCodes.mutateAsync(field.replace(/\s/g, "")))}
          />
          <AdminConfirm
            open={asking === "off"}
            onOpenChange={(v) => setAsking(v ? "off" : null)}
            spec={{ title: "Turn off two-factor?", body: "Signing in will ask for your password only. Your backup codes stop working.", confirmLabel: "Turn off", danger: true, field: codeField }}
            onConfirm={({ field }) => turnOff.mutateAsync(field.replace(/\s/g, ""))}
          />
          <CodesDialog codes={codes} onDone={() => setCodes(null)} />
        </>
      )}
    </Section>
  );
}

function PasswordPanel() {
  const [open, setOpen] = React.useState(false);
  const changed = seenWhen(useTotp().data?.password_changed_at);
  return (
    <section className="flex flex-col overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg">
      <header className="flex min-h-[50px] items-center border-b border-dc-line px-5 py-4">
        <h2 className="dc-eyebrow text-dc-muted">Password</h2>
      </header>
      <SectionRow title="Password" meta={changed ? `Changed ${changed}` : undefined}>
        <DcButton size="sm" onClick={() => setOpen(true)}>
          Change
        </DcButton>
      </SectionRow>
      <ChangePasswordDialog open={open} onOpenChange={setOpen} />
    </section>
  );
}

function SessionsPanel() {
  const router = useRouter();
  const qc = useQueryClient();
  const sessions = useMySessions();
  const signOut = useSignOutSession();
  const everywhere = useSignOutEverywhere();
  const [ending, setEnding] = React.useState<ReadonlySet<string>>(new Set());
  const [askAll, setAskAll] = React.useState(false);

  async function end(id: string) {
    setEnding((s) => new Set(s).add(id));
    try {
      await signOut.mutateAsync(id);
    } catch {
      // The row stays; the error toast below says why.
    } finally {
      setEnding((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <Section eyebrow="Signed in on" meta={(list: { id: string }[]) => `${list.length} device${list.length === 1 ? "" : "s"}`} query={sessions} what="Your sessions" rows={2}>
      {(list) => (
        <>
          {list.map((s) => (
            <SectionRow key={s.id} title={s.device} meta={sessionMeta(s)}>
              {s.current ? (
                <DcTag tone="info" dot={false}>
                  This device
                </DcTag>
              ) : (
                <DcButton size="sm" tone="ghost" disabled={ending.has(s.id)} onClick={() => void end(s.id)}>
                  {ending.has(s.id) ? "Signing out…" : "Sign out"}
                </DcButton>
              )}
            </SectionRow>
          ))}
          {signOut.isError && ending.size === 0 ? (
            <p role="alert" className="dc-caption border-t border-dc-line px-5 py-2.5 text-dc-bad-ink">
              {signOut.error instanceof Error ? signOut.error.message : "That session couldn’t be signed out."}
            </p>
          ) : null}
          <div className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
            <p className="dc-caption min-w-0 flex-1 text-dc-muted">Lost a device? Sign out everywhere, including here.</p>
            <DcButton size="sm" className={dangerButton} onClick={() => setAskAll(true)}>
              Sign out everywhere
            </DcButton>
          </div>
          <AdminConfirm
            open={askAll}
            onOpenChange={setAskAll}
            spec={{ title: "Sign out everywhere?", body: "Every device signed in to your account is signed out, this one too. You’ll sign in again here.", confirmLabel: "Sign out everywhere", danger: true }}
            onConfirm={async () => {
              await everywhere.mutateAsync();
              qc.clear();
              router.replace(V2_PAGES.login);
              router.refresh();
            }}
          />
        </>
      )}
    </Section>
  );
}

function TrustedPanel() {
  const trusted = useTrustedDevices();
  const forget = useForgetDevice();
  const [asking, setAsking] = React.useState<string | null>(null);
  // An older server has no trusted computers, and Figma draws no panel while
  // there are none (assumed, 11 Dec): it shows once a computer is trusted.
  if (trusted.data === null || trusted.data?.items.length === 0) return null;
  return (
    <Section eyebrow="Trusted computers" meta={(d: { items: unknown[] } | null) => (d ? `${d.items.length}` : "")} query={trusted} what="Your trusted computers" rows={1}>
      {(d) =>
        d === null ? null : (
          <>
            {d.items.length === 0 ? (
              <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">None. Tick “Trust this computer” at sign-in to skip the code for {d.trust_days} days.</p>
            ) : (
              d.items.map((t) => (
                <SectionRow key={t.id} title={t.device || "Unknown computer"} meta={[t.ip_address, t.last_used_at ? `used ${seenWhen(t.last_used_at)}` : null, dayOf(t.expires_at) ? `until ${dayOf(t.expires_at)}` : null, t.this_device ? "this computer" : null].filter(Boolean).join(" · ")}>
                  <DcButton size="sm" tone="ghost" disabled={forget.isPending && forget.variables === t.id} onClick={() => setAsking(t.id)}>
                    {forget.isPending && forget.variables === t.id ? "Forgetting…" : "Forget"}
                  </DcButton>
                </SectionRow>
              ))
            )}
            {d.items.length > 1 ? (
              <div className="flex justify-end border-t border-dc-line px-5 py-3">
                <DcButton size="sm" tone="ghost" onClick={() => setAsking("all")}>
                  Forget all
                </DcButton>
              </div>
            ) : null}
            <AdminConfirm
              open={asking != null}
              onOpenChange={(v) => (v ? undefined : setAsking(null))}
              spec={{ title: asking === "all" ? "Forget every trusted computer?" : "Forget this computer?", body: "Signing in there will ask for your code again.", confirmLabel: "Forget" }}
              onConfirm={() => forget.mutateAsync(asking!)}
            />
          </>
        )
      }
    </Section>
  );
}

export function MySecurity() {
  const { data: user } = useSession();
  const name = user?.full_name || user?.username;
  const subtitle = ["Your own sign-in", name, user?.email].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="My security" subtitle={subtitle} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <TwoFactorPanel />
          <PasswordPanel />
        </div>
        <div className="w-full shrink-0 lg:w-[420px]">
          <div className="flex flex-col gap-4">
            <SessionsPanel />
            <TrustedPanel />
          </div>
        </div>
      </div>
    </div>
  );
}


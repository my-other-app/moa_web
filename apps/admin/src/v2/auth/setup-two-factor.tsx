"use client";

/**
 * A0.3 "Turn on two-factor" (713:12119): three numbered steps, the QR code
 * (160, drawn here from the link: the secret never goes to a QR service),
 * the key in groups of four, the code, Turn on. Then the backup codes, once.
 * POST /auth/2fa/setup on arrival, /auth/2fa/enable with the code.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { drawQr, groupKey } from "@moa/app-kit";
import { DcButton } from "@moa/dc";

import { V2 } from "../nav";
import { CodesList, copyCodes } from "../security/codes";
import { RECOVERY_CODE_COUNT, useEnableTotp, useStartSetup } from "../security/queries";
import { AdminTextField } from "../ui/field";
import { AuthCard, AuthNotice } from "./auth-card";

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-start gap-2.5">
      <span className="dc-caption grid size-6 shrink-0 place-items-center rounded-xl bg-dc-accent-soft text-dc-ink">{n}</span>
      <p className="dc-small min-w-0 flex-1 text-dc-ink">{children}</p>
    </div>
  );
}

/** Figma's QR placeholder (160, sunken, line border, "QR code"): the preview's stand-in for the real code. */
function QrStandIn() {
  return (
    <div className="flex w-full justify-center">
      <div aria-hidden="true" className="dc-caption grid size-40 place-items-center rounded-xl border border-dc-line bg-dc-sunken text-dc-muted">
        QR code
      </div>
    </div>
  );
}

function Qr({ uri }: { uri: string }) {
  const qr = React.useMemo(() => drawQr(uri), [uri]);
  return (
    <div className="flex w-full justify-center">
      <div className="size-40 overflow-hidden rounded-xl border border-dc-line bg-white p-1.5">
        {qr ? (
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} className="size-full" role="img" aria-label="QR code for your authenticator app" shapeRendering="crispEdges">
            <path d={qr.path} fill="#111827" />
          </svg>
        ) : (
          <p className="dc-caption p-3 text-dc-muted">This code couldn’t be drawn. Use the key below.</p>
        )}
      </div>
    </div>
  );
}

/**
 * `preview` (the /dc-preview route only) draws a fixed key without calling the API,
 * and Figma's QR placeholder in place of the drawn code.
 */
export function SetupTwoFactor({ preview }: { preview?: { provisioning_uri: string; secret: string } } = {}) {
  const router = useRouter();
  const start = useStartSetup();
  const enable = useEnableTotp();
  const [code, setCode] = React.useState("");
  const [short, setShort] = React.useState(false);
  const [codes, setCodes] = React.useState<string[] | null>(null);
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current || preview) return;
    started.current = true;
    start.mutate();
  }, [start, preview]);

  if (codes) {
    return (
      <AuthCard title="Save your backup codes" body={`Each of these ${codes.length} codes works once if you lose your phone. They aren’t shown again.`}>
        <CodesList codes={codes} />
        <div className="flex w-full gap-2">
          <DcButton className="flex-1" onClick={() => void copyCodes(codes)}>
            Copy all
          </DcButton>
          <DcButton
            tone="accent"
            className="flex-1"
            onClick={() => {
              router.replace(V2);
              router.refresh();
            }}
          >
            I’ve saved them
          </DcButton>
        </div>
      </AuthCard>
    );
  }

  const setup = preview ?? start.data;
  const ready = /^\d{6}$/.test(code.replace(/\s/g, ""));
  return (
    <AuthCard title="Turn on two-factor" body="Required for every admin. Takes about a minute.">
      <Step n={1}>Scan this code with an authenticator app (Google Authenticator, 1Password, Authy).</Step>
      <Step n={2}>Type the 6-digit code it shows.</Step>
      <Step n={3}>Save your {RECOVERY_CODE_COUNT} backup codes somewhere safe.</Step>
      {start.isError ? (
        <AuthNotice>
          {start.error instanceof Error ? start.error.message : "Two-factor setup couldn’t start."}{" "}
          <button type="button" className="underline" onClick={() => start.mutate()}>
            Try again
          </button>
        </AuthNotice>
      ) : setup ? (
        <>
          {preview ? <QrStandIn /> : <Qr uri={setup.provisioning_uri} />}
          <p className="dc-caption w-full text-dc-text">
            Can’t scan? Enter this key: <span className="select-all">{groupKey(setup.secret)}</span>
          </p>
        </>
      ) : (
        <div role="status" aria-label="Loading" className="mx-auto size-40 animate-pulse rounded-xl bg-dc-sunken" />
      )}
      <form
        noValidate
        className="flex w-full flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (enable.isPending || !setup) return;
          // Figma draws Turn on lit before a code is typed; a short code says so (as A0.2's Verify).
          if (!ready) return setShort(true);
          try {
            setCodes(await enable.mutateAsync(code.replace(/\s/g, "")));
          } catch {
            setCode("");
          }
        }}
      >
        <AdminTextField
          label="Code from the app"
          value={code}
          onChange={(v) => {
            setCode(v);
            setShort(false);
          }} inputMode="numeric" autoComplete="one-time-code" disabled={!setup || enable.isPending} />
        {enable.isError ? (
          <AuthNotice>{enable.error instanceof Error ? enable.error.message : "That code didn’t work."}</AuthNotice>
        ) : short ? (
          <AuthNotice>Type all 6 digits.</AuthNotice>
        ) : null}
        <DcButton type="submit" tone="accent" className="w-full" disabled={!setup || enable.isPending}>
          {enable.isPending ? "Turning on…" : "Turn on"}
        </DcButton>
      </form>
    </AuthCard>
  );
}

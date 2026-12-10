"use client";

/**
 * Two club actions from backend batches 4 and 5 (waits on deploy):
 *   - the public **Verified tag** (BATCH5 item 2, PUT /admin/clubs/{id}/verified;
 *     not "approved", which every listed club is). Read from the club's
 *     moderation card (`verified_badge`); an older server sends no field and
 *     the panel isn't drawn.
 *   - **Email owner** (BATCH4 G, POST /admin/clubs/{id}/email-owner): a plain
 *     mail to the owner's sign-in address, audited. On an older server the
 *     route is missing: the dialog says so and offers the admin's own mail.
 */

import * as React from "react";
import { DcButton, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";
import { isRouteMissing } from "@moa/api";

import { EMAIL_MESSAGE_MAX, EMAIL_SUBJECT_MAX, useEmailClubOwner, useSetVerifiedTag, validOwnerEmail } from "../data/batch4";
import { useClubModeration } from "../data/console";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField, adminInput } from "../ui/field";
import { dayLabel } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";

export function VerifiedTagPanel({ clubId, clubName }: { clubId: number; clubName: string }) {
  const m = useClubModeration(clubId);
  const set = useSetVerifiedTag(clubId);
  const [asking, setAsking] = React.useState(false);
  const on = m.data?.verified_badge;
  if (on == null) return null;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Verified tag" meta={on ? <DcTag tone="brand">On</DcTag> : undefined} />
      <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center">
        <p className="dc-small min-w-0 flex-1 text-dc-text">
          {on ? `Shown beside ${clubName} on its events and pages${m.data?.verified_badge_at ? ` since ${dayLabel(m.data.verified_badge_at)}` : ""}.` : "A tick beside the club’s name on its events and pages, for clubs you’ve checked are who they say."}
        </p>
        <LimitedButton cap="moderate" tone={on ? "ghost" : "accent"} danger={on} onClick={() => setAsking(true)}>
          {on ? "Take the tag off…" : "Give the tag…"}
        </LimitedButton>
      </div>
      <AdminConfirm
        open={asking}
        onOpenChange={setAsking}
        spec={{
          title: on ? `Take the Verified tag off ${clubName}?` : `Give ${clubName} the Verified tag?`,
          body: on ? "The tick leaves its events and pages within a minute." : "The tick shows beside its name on its events and pages within a minute.",
          confirmLabel: on ? "Take it off" : "Give the tag",
          danger: on,
          reason: { label: "Note (in the activity log)", placeholder: on ? "Why it comes off" : "What you checked", min: 3 },
        }}
        onConfirm={({ reason }) => set.mutateAsync({ verified: !on, note: reason })}
      />
    </DcPanel>
  );
}

/** "Email owner…" with a subject and a message; exported for M3. */
export function EmailOwnerButton({ clubId, clubName, ownerEmail, size = "sm", tone = "ghost", label = "Email owner…" }: { clubId: number; clubName: string; ownerEmail?: string | null; size?: "sm" | "md"; /** M3 draws it as the secondary App Button "Email owner". */ tone?: "ghost" | "secondary"; label?: string }) {
  const send = useEmailClubOwner();
  // The server allows Moderate or Manage money (Support, Content, Finance, Owner).
  const money = useCanV2("manage_money");
  const [open, setOpen] = React.useState(false);
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const mailto = ownerEmail ? `mailto:${ownerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}` : null;
  return (
    <>
      <LimitedButton cap={money ? "manage_money" : "moderate"} tone={tone} size={size} onClick={() => setOpen(true)}>
        {sent ? "Emailed ✓" : label}
      </LimitedButton>
      <AdminConfirm
        open={open}
        onOpenChange={setOpen}
        spec={{
          title: `Email ${clubName}’s owner`,
          body: `Goes to ${ownerEmail || "the owner’s sign-in address"} from the platform. The activity log keeps the subject, not the words.`,
          confirmLabel: "Send",
          valid: validOwnerEmail(subject, message),
          content: (
            <div className="flex flex-col gap-3">
              <AdminTextField label={`Subject (${subject.length}/${EMAIL_SUBJECT_MAX})`} value={subject} onChange={setSubject} maxLength={EMAIL_SUBJECT_MAX} />
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`owner-mail-${clubId}`} className="dc-small-medium text-dc-ink">
                  Message
                </label>
                <textarea id={`owner-mail-${clubId}`} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={EMAIL_MESSAGE_MAX} rows={6} className={adminInput} />
                <p className="dc-caption text-dc-muted">A blank line starts a new paragraph.</p>
              </div>
              {mailto ? (
                <DcButton size="sm" tone="ghost" href={mailto} className="self-start">
                  Or write from your own mail
                </DcButton>
              ) : null}
            </div>
          ),
        }}
        onConfirm={async () => {
          try {
            await send.mutateAsync({ clubId, subject, message });
          } catch (e) {
            if (isRouteMissing(e)) throw new Error("This server can’t send it yet (it arrives with the next server update). Write from your own mail instead.");
            throw e;
          }
          setSubject("");
          setMessage("");
          setSent(true);
        }}
      />
    </>
  );
}

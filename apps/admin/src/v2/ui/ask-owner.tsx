"use client";

/**
 * "Ask an owner" on a support case (owner, 9 Dec; batch 4 item A): the
 * picked owner gets an alert in their own bell and an email, both linked to
 * the case; the question stays on the case as an internal note. Owners come
 * from `owners` on GET /admin/ops/me. Waits on deploy: an older server has
 * neither the owners nor the route, so the button is not drawn there.
 */

import * as React from "react";
import { DcButton } from "@moa/dc";

import { useOpsMe } from "@/features/ops/queries";
import { useAskOwner } from "../data/batch4";
import { AdminConfirm } from "./confirm";
import { useOwners } from "./role-limit";

export function AskOwnerButton({ caseId }: { caseId: number }) {
  const ops = useOpsMe();
  const owners = useOwners();
  const ask = useAskOwner(caseId);
  const [open, setOpen] = React.useState(false);
  const [picked, setPicked] = React.useState<number | null>(null);
  const [sent, setSent] = React.useState<string | null>(null);
  // `owners` on ops/me marks a server with the ask route (batch 4 A).
  if (!ops.data?.owners || owners.length === 0) return null;
  const chosen = owners.find((o) => o.id === picked) ?? owners[0]!;
  return (
    <>
      <DcButton size="sm" onClick={() => setOpen(true)}>
        Ask an owner…
      </DcButton>
      {sent ? <span className="dc-caption self-center text-dc-muted">{sent}</span> : null}
      <AdminConfirm
        open={open}
        onOpenChange={setOpen}
        spec={{
          title: "Ask an owner about this case",
          body: "They get it in their bell and by email, with a link here. Your question stays on the case as an internal note.",
          confirmLabel: `Ask ${chosen.name.split(" ")[0]}`,
          reason: { label: "Your question", placeholder: "What do you need them to decide?", min: 3 },
          content: (
            <div className="flex items-center gap-2">
              <label className="dc-small-medium text-dc-ink" htmlFor="ask-owner-case">
                Owner
              </label>
              <select id="ask-owner-case" value={chosen.id} onChange={(e) => setPicked(Number(e.target.value))} className="dc-small h-8 rounded-dc-img border border-dc-field-line bg-dc-bg px-2 text-dc-ink">
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          ),
        }}
        onConfirm={async ({ reason }) => {
          await ask.mutateAsync({ ownerId: chosen.id, question: reason });
          setSent(`Asked ${chosen.name}.`);
        }}
      />
    </>
  );
}

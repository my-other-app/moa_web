"use client";

/**
 * Backup codes, shown once (only hashes are stored): a grid of the codes,
 * Copy all, and a button to say they're saved. Used after setup (A0.3) and
 * after "Make new codes" (SEC1).
 */

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, toast } from "@moa/ui";
import { DcButton } from "@moa/dc";

export function CodesList({ codes }: { codes: string[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2">
      {codes.map((c) => (
        <li key={c} className="dc-mono rounded-dc-img border border-dc-line bg-dc-sunken px-3 py-2 text-center text-dc-ink">
          {c}
        </li>
      ))}
    </ul>
  );
}

export async function copyCodes(codes: string[]) {
  try {
    await navigator.clipboard.writeText(codes.join("\n"));
    toast.success("Copied");
  } catch {
    toast.error("Couldn’t copy. Select the codes and copy them by hand.");
  }
}

export function CodesDialog({ codes, onDone }: { codes: string[] | null; onDone: () => void }) {
  return (
    <Dialog open={codes != null} onOpenChange={(v) => (!v ? onDone() : undefined)}>
      <DialogContent className="dc gap-0 overflow-hidden rounded-dc-xl border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
        <div className="flex flex-col gap-4 p-6">
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="dc-title-m text-dc-ink">Save your backup codes</DialogTitle>
            <DialogDescription className="dc-small text-dc-text">Each works once if you lose your phone. They aren’t shown again, and your old codes no longer work.</DialogDescription>
          </DialogHeader>
          {codes ? <CodesList codes={codes} /> : null}
          <div className="flex justify-end gap-2">
            <DcButton size="sm" onClick={() => codes && void copyCodes(codes)}>
              Copy all
            </DcButton>
            <DcButton size="sm" tone="accent" onClick={onDone}>
              I’ve saved them
            </DcButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

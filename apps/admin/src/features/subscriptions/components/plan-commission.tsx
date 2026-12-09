"use client";

/**
 * Commission per club plan (BATCH8 item 2, owner "Payouts detail (8 Dec)"):
 * a % of each platform-gateway ticket payment, after Razorpay's fee, default
 * 0, audited. Saved on its own (PUT /admin/plans/{id}/commission), never with
 * the plan form. Only orders made after a change pay the new rate. An older
 * server sends no commission_bps: then this says it waits on deploy.
 */

import * as React from "react";
import { ApiError } from "@moa/api";

import { bpsWords, percentToBps, useSetCommission } from "@/v2/data/batch8";

export function PlanCommission({ planId, bps, canEdit }: { planId: number; bps: number | null; canEdit: boolean }) {
  const save = useSetCommission();
  const [text, setText] = React.useState<string | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const value = text ?? (bps == null ? "" : String(bps / 100));
  const parsed = percentToBps(value);
  if (bps == null && text == null) {
    return <p className="text-[12px] text-ink-3">Commission: waits on deploy (batch 8).</p>;
  }
  return (
    <div className="field">
      <label htmlFor={`plan-commission-${planId}`}>Commission on ticket sales (%)</label>
      <div className="flex items-center gap-2">
        <input
          id={`plan-commission-${planId}`}
          className="input max-w-32"
          inputMode="decimal"
          value={value}
          disabled={!canEdit || save.isPending}
          onChange={(e) => { setText(e.target.value); setProblem(null); }}
        />
        {canEdit ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={parsed == null || parsed === bps || save.isPending}
            onClick={async () => {
              if (parsed == null) return;
              try {
                await save.mutateAsync({ planId, bps: parsed });
                setText(null);
              } catch (e) {
                setProblem(e instanceof ApiError ? e.message : "Couldn’t save the commission");
              }
            }}
          >
            {save.isPending ? "Saving…" : "Save"}
          </button>
        ) : null}
      </div>
      <p className="text-[12px] text-ink-3">
        {problem ?? (text != null && parsed == null ? "0 to 50, at most two decimals" : `Now ${bpsWords(bps)}. Applies to orders made after a change; kept on refunds.`)}
      </p>
    </div>
  );
}

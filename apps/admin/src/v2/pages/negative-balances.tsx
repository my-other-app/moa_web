"use client";

/**
 * Clubs below zero (not drawn; BATCH8 item 3, owner "Payouts detail (8 Dec)"):
 * refunds after a payout carry forward as a negative balance; H1's "Clubs
 * negative 30+ days" row opens this list. GET /admin/payouts/negative
 * (keyset, longest negative first). A row opens the club's statement (MS1).
 * Waits on deploy (batch 8).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { DcButton } from "@moa/dc";

import { ListScreen, dayLabel, num, rupees } from "../ui/list-screen";
import { ListRow, PersonCell } from "../ui/table";
import { useNegativeBalances, type fetchNegativeBalances } from "../data/batch8";

type Row = NonNullable<Awaited<ReturnType<typeof fetchNegativeBalances>>>["items"][number];
const GRID = "grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]";

export function NegativeBalances() {
  const router = useRouter();
  const [days, setDays] = React.useState(30);
  const [after, setAfter] = React.useState<(string | null)[]>([null]);
  const page = useNegativeBalances({ days, after: after[after.length - 1] });
  const missing = page.isSuccess && page.data == null;
  const query = { ...page, data: page.data ? { items: page.data.items, total: null } : page.data === null ? { items: [], total: 0 } : undefined };
  return (
    <ListScreen<Row>
      title="Clubs below zero"
      subtitle="Refunds after a payout come off the club’s next payout. These clubs have stayed below zero."
      views={
        <div className="flex gap-2">
          {[0, 30].map((d) => (
            <DcButton key={d} tone={days === d ? "accent" : "secondary"} onClick={() => { setDays(d); setAfter([null]); }}>
              {d ? "30+ days" : "All"}
            </DcButton>
          ))}
        </div>
      }
      eyebrow={missing ? "Not on this server yet" : "Longest below zero first"}
      meta={missing ? "waits on deploy (batch 8)" : undefined}
      grid={GRID}
      head={["Club", <span key="a" className="block text-right">Below zero by</span>, <span key="s" className="block text-right">Since</span>]}
      query={query}
      what="Clubs below zero"
      empty={missing ? "This list isn’t on this server yet (batch 8)." : "No club is below zero."}
      offset={0}
      page={after.length}
      pageSize={50}
      onPage={() => undefined}
      renderRow={(r) => {
        const id = r.club?.id ?? r.club_id ?? 0;
        return (
          <ListRow key={id} grid={GRID} onOpen={() => router.push(`/v2/payouts/${id}`)} label={`Open ${r.club?.name ?? "the club"}’s statement`}>
            <PersonCell name={r.club?.name ?? `Club #${id}`} sub={`${num(r.days)} days`} />
            <span className="dc-mono text-right">{rupees(Math.abs(r.amount))}</span>
            <span className="dc-mono text-right text-dc-muted">{r.negative_since ? dayLabel(r.negative_since) : "—"}</span>
          </ListRow>
        );
      }}
    >
      {page.data?.next ? (
        <div className="flex justify-center pt-3">
          <DcButton tone="secondary" onClick={() => setAfter((c) => [...c, page.data!.next ?? null])}>More clubs</DcButton>
        </div>
      ) : null}
    </ListScreen>
  );
}

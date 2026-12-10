"use client";

import * as React from "react";
import { Button, toast } from "@moa/ui";
import { CheckIcon, ClipboardListIcon, PrinterIcon, SearchIcon, UserPlusIcon } from "lucide-react";

import { PrintFrame, cardPdfUrl } from "@/features/idcards";
import { PrintChoice } from "@/features/printing";
import { formatDateTime } from "@moa/app-kit";

import { gateHeaders, sendCardToPrinter } from "../api";
import { outcomeCard, type OutcomeCardModel } from "../lib/outcome-copy";
import { useCheckInByHand, useLetInAgain, useGuestSearch } from "../queries";
import { ROLE_LABEL, SEARCH_MIN, missingOf, type DoorPurpose, type GateContext } from "../schemas";
import { DeskGuest } from "./desk-rewards";
import { DOOR_LABEL, DoorSpinner } from "./door-kit";
import { MissingAnswersStrip } from "./missing-answers-sheet";
import { OutcomeCard } from "./outcome-card";

/**
 * A dead phone, a ticket left at home, a name read off a list: find them, check them in by hand.
 * At a station the same search records a visit by hand; at a swag desk it opens the guest's rewards.
 */
export function FindPanel({ gateKey, ctx, door, purpose = null }: { gateKey: string | null; ctx: GateContext; door: string; purpose?: DoorPurpose | null }) {
  const [q, setQ] = React.useState("");
  const [settled, setSettled] = React.useState("");
  React.useEffect(() => {
    const t = setTimeout(() => setSettled(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const results = useGuestSearch(gateKey, ctx.event.id, settled);
  const byHand = useCheckInByHand(gateKey, ctx.event.id);
  const again = useLetInAgain(gateKey, ctx.event.id);
  // Owner, 11 Dec: only an organiser (full gate access) can let someone already in through again.
  const organiser = ctx.permissions.full;
  const [card, setCard] = React.useState<OutcomeCardModel | null>(null);
  const [printing, setPrinting] = React.useState<string | null>(null);
  // With a print station online, "Print" asks where: the station (the default) or this screen.
  const stationOnline = (ctx.printers?.online ?? 0) > 0;
  const [choosing, setChoosing] = React.useState<{ id: string; name: string } | null>(null);
  const printHere = (id: string) => setPrinting(cardPdfUrl(ctx.event.id, id, { source: "manual", record: true, door }));
  // The guest whose missing answers are open under their row.
  const [filling, setFilling] = React.useState<string | null>(null);
  // At a swag desk: the guest whose rewards are open.
  const [deskGuest, setDeskGuest] = React.useState<string | null>(null);
  const mayPrint = (printedAt: string | null | undefined) => !printedAt || ctx.event.reprint_policy === "anyone" || (ctx.event.reprint_policy === "organiser" && ctx.permissions.full);
  const admit = async (id: string) => {
    try {
      const res = await byHand.mutateAsync({ registrationId: id, door });
      setCard(outcomeCard(res, door, { organiser }));
      void results.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : purpose === "station" ? "Could not record the visit" : "Could not check them in");
    }
  };
  const letIn = async (id: string) => {
    try {
      const res = await again.mutateAsync({ registrationId: id, door });
      // A server without re-entries answers "already in": say so rather than pretend.
      if (res.outcome === "ALREADY_CHECKED_IN" && !res.again && !res.test_mode) toast.error("Letting someone in again isn't switched on yet. Try again after the next update.");
      setCard(outcomeCard(res, door, { organiser }));
      void results.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not let them in again");
    }
  };
  if (purpose === "swag_desk" && deskGuest)
    return (
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4">
        <DeskGuest gateKey={gateKey} eventId={ctx.event.id} door={door} registrationId={deskGuest} canHandOver={ctx.quests?.can_hand_over ?? ctx.permissions.merch} onClose={() => setDeskGuest(null)} />
      </div>
    );
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4">
      {printing ? <PrintFrame key={printing} url={printing} headers={gateHeaders(gateKey)} onDone={() => setTimeout(() => setPrinting(null), 4000)} /> : null}
      {choosing ? (
        <PrintChoice
          name={choosing.name}
          open
          onClose={() => setChoosing(null)}
          send={(override) => sendCardToPrinter(gateKey, ctx.event.id, choosing.id, override, door)}
          onLocal={() => printHere(choosing.id)}
          canOverride={ctx.permissions.full}
        />
      ) : null}
      {card ? <OutcomeCard card={card} onDismiss={() => setCard(null)} /> : null}
      <div>
        <label htmlFor="gate-find" className={DOOR_LABEL}>
          Name, email, ticket or admission no.
        </label>
        <div className="search h-11">
          <SearchIcon aria-hidden="true" />
          <input id="gate-find" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing a name" autoComplete="off" className="text-[16px]" />
        </div>
      </div>
      {settled.length < SEARCH_MIN ? (
        <p className="text-ink-3 text-[13px] leading-[1.55]">
          {purpose === "station"
            ? `Three letters is enough. A visit recorded here is by hand at ${door}.`
            : purpose === "swag_desk"
              ? "Three letters is enough. Pick them to see the rewards they unlocked."
              : `Three letters is enough. Checking someone in here is recorded as by hand at ${door}.`}
        </p>
      ) : !results.data && results.isFetching ? (
        <p className="text-ink-2 flex items-center gap-2 text-[13px]">
          <DoorSpinner className="size-3.5" /> Looking through the list…
        </p>
      ) : results.data?.length ? (
        <ul className="bg-surface border-line-soft divide-line-soft shadow-card divide-y overflow-hidden rounded-[var(--radius-card)] border">
          {results.data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-[180px]">
                <div className="text-ink truncate text-[15px] font-medium">{r.name}</div>
                <div className="text-ink-3 truncate font-mono text-[11px]">
                  {[r.admission_no, r.ticket_id, ROLE_LABEL[r.role] ?? r.role, r.email].filter(Boolean).join(" · ")}
                </div>
                {missingOf(r).length ? (
                  <button
                    type="button"
                    disabled={!ctx.permissions.check_in}
                    aria-expanded={filling === r.id}
                    onClick={() => setFilling(filling === r.id ? null : r.id)}
                    className="bg-caution-soft text-caution mt-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium disabled:cursor-default"
                  >
                    <ClipboardListIcon aria-hidden="true" className="size-3.5" />
                    {missingOf(r).length === 1 ? "1 answer missing" : `${missingOf(r).length} answers missing`}
                    <span className="sr-only"> for {r.name}</span>
                  </button>
                ) : null}
              </div>
              {purpose === "station" ? (
                <Button type="button" size="lg" disabled={byHand.isPending} onClick={() => void admit(r.id)}>
                  Record visit
                </Button>
              ) : purpose === "swag_desk" ? (
                <Button type="button" size="lg" variant="secondary" onClick={() => setDeskGuest(r.id)}>
                  Rewards
                </Button>
              ) : r.checked_in_at ? (
                <div className="flex items-center gap-2">
                  <span className="bg-admit-soft text-admit inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium">
                    <CheckIcon aria-hidden="true" className="size-3.5" />
                    In · {formatDateTime(r.checked_in_at)}
                  </span>
                  {organiser ? (
                    <Button type="button" size="lg" variant="secondary" disabled={again.isPending} onClick={() => void letIn(r.id)}>
                      Let in again
                    </Button>
                  ) : null}
                  {mayPrint(r.badge_printed_at) ? (
                    <Button type="button" size="lg" variant="secondary" aria-label={`Print card for ${r.name}`} onClick={() => (stationOnline ? setChoosing({ id: r.id, name: r.name }) : printHere(r.id))}>
                      <PrinterIcon /> Print
                    </Button>
                  ) : null}
                </div>
              ) : r.is_paid ? (
                <Button type="button" size="lg" disabled={byHand.isPending} onClick={() => void admit(r.id)}>
                  Check in
                </Button>
              ) : (
                <span className="bg-refuse-soft text-refuse rounded-full px-2.5 py-1 text-[12px] font-medium">Not paid</span>
              )}
              {filling === r.id && missingOf(r).length ? (
                <div className="-mx-4 -mb-3 basis-full">
                  <MissingAnswersStrip key={r.id} gateKey={gateKey} ctx={ctx} registrationId={r.id} name={r.name} missing={missingOf(r)} startOpen onChange={(left) => (left.length ? null : setFilling(null))} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-line text-ink-2 flex items-start gap-3 rounded-[var(--radius-card)] border border-dashed px-4 py-3.5 text-[13px] leading-[1.55]">
          <UserPlusIcon aria-hidden="true" className="text-ink-3 mt-0.5 size-4 shrink-0" />
          <p>{purpose ? "Nobody on the list matches. Try fewer letters, or their email." : "Nobody on the list matches. If they are at the door with no record, register them under Walk-up."}</p>
        </div>
      )}
    </div>
  );
}

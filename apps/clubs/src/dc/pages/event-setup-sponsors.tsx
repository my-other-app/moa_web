"use client";

/**
 * Setup › Sponsors (Figma F32.1–F32.3).
 *
 * The event's own sponsors and partners — the logos on its public page and
 * in the app — on the product's real model: a kind (sponsor or partner), a
 * name, a label the page shows under it ("Title sponsor"), a link and a
 * logo, in an order. Each row saves on its own, as today; nothing waits for
 * a Save bar. The club's year-round partners can be added in one click.
 *
 * What the frames add that the product does not track — promised cash and
 * who paid, tiers with a cap, what each sponsor gets, a contact, a dark
 * logo, switches for where logos print, asking a sponsor for their logo,
 * on-the-day deliverables and booth scans (F32.4–F32.6) — is in PARITY
 * (G36–G42). Sponsorship money that was logged in the event's money is shown.
 */

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, ImagePlusIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { pickImage } from "@moa/app-kit";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import { useMyClub, usePick, type ClubPartner } from "@/features/club";
import {
  KIND_WORDS,
  LABEL_MAX,
  LINK_MAX,
  LogoTile,
  MAX_EVENT_PARTNERS,
  NAME_MAX,
  byKind,
  moved,
  partnerDraftSchema,
  partnersSupported,
  useAddFromClubPartners,
  useCreateEventPartner,
  useDeleteEventPartner,
  useEventPartners,
  useOrderEventPartners,
  useOrdering,
  useUpdateEventPartner,
  useUploadEventPartnerLogo,
  type EventPartner,
  type PartnerKind,
} from "@/features/event-partners";
import { publicUrl, type EventDetail } from "@/features/events";
import { useFinance } from "@/features/finance";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcChoiceCard, DcField, DcLabelNote, dcInput } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const LOGO_SIZES = ["thumbnail", "medium", "original", "large"] as const;
const logoOf = (p: { logo?: EventPartner["logo"] }) => pickImage(p.logo, [...LOGO_SIZES]);
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const hostOf = (link: string | null | undefined) => {
  if (!link) return null;
  try {
    return new URL(link).host.replace(/^www\./, "");
  } catch {
    return link;
  }
};

/* ── Page ─────────────────────────────────────────────────────────────── */

export function DcEventSetupSponsors({ eventId, open }: { eventId: number; open?: "new" }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Sponsors" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      {partnersSupported(d) ? (
        <Body detail={d} stage={stage} startOpen={open} />
      ) : (
        <div className="rounded-dc-lg bg-dc-sunken px-4 py-3.5">
          <p className="dc-small-medium text-dc-ink">Sponsors aren&apos;t available on this server yet</p>
          <p className="dc-caption text-dc-text">Once it&apos;s updated, the event&apos;s sponsors and partners are added here.</p>
        </div>
      )}
    </div>
  );
}

type Editing = { row: EventPartner | null; kind: PartnerKind };

function Body({ detail, stage, startOpen }: { detail: EventDetail; stage: StageKey; startOpen?: "new" }) {
  const eventId = detail.id;
  const { can } = useAccess();
  const list = useEventPartners(eventId);
  const club = useMyClub();
  const [editing, setEditing] = React.useState<Editing | null>(startOpen === "new" ? { row: null, kind: "sponsor" } : null);
  const rows = React.useMemo(() => list.data ?? [], [list.data]);

  if (list.isPending) return <DcSkeletonPage />;
  if (list.isError) return <DcErrorState onRetry={() => list.refetch()} />;

  const groups = byKind(rows);
  const full = rows.length >= MAX_EVENT_PARTNERS;
  const onEvent = new Set(rows.map((r) => r.club_partner_id).filter((v): v is number => typeof v === "number"));
  const clubLeft = (club.data?.partners ?? []).filter((p) => !onEvent.has(p.id));
  const noLogo = rows.filter((r) => !logoOf(r));
  const editable = can.edit_events;
  const add = (kind: PartnerKind = "sponsor") => setEditing({ row: null, kind });
  const sub = rows.length
    ? [
        groups.sponsor.length ? `${groups.sponsor.length} ${groups.sponsor.length === 1 ? "sponsor" : "sponsors"}` : null,
        groups.partner.length ? `${groups.partner.length} ${groups.partner.length === 1 ? "partner" : "partners"}` : null,
        "shown on the event page and in the app",
      ]
        .filter(Boolean)
        .join(" · ")
    : "Who is backing this event — their logos, names and links on the event page";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Sponsors</h2>
          <p className="dc-small text-dc-text">{sub}</p>
        </div>
        {rows.length ? (
          <div className="flex flex-wrap items-center gap-2">
            {stage !== "draft" ? <DcButton href={publicUrl(detail)}>Preview event page</DcButton> : null}
            {editable ? (
              <DcButton tone="accent" icon={PlusIcon} disabled={full} onClick={() => add()}>
                Add sponsor
              </DcButton>
            ) : null}
          </div>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <>
          <div className="flex flex-col items-center gap-3 rounded-dc-xl border border-dashed border-dc-line px-5 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-dc-lg border border-dc-line bg-dc-subtle text-dc-muted">
              <ImagePlusIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="dc-title-m text-dc-ink">No sponsors yet</p>
            <p className="dc-body max-w-[440px] text-dc-text">Add who is backing the event. Their logos show on the event page and in the app, sponsors first, then partners.</p>
            {editable ? (
              <div className="flex flex-wrap justify-center gap-2">
                <DcButton tone="accent" onClick={() => add("sponsor")}>
                  Add sponsor
                </DcButton>
                <DcButton onClick={() => add("partner")}>Add partner</DcButton>
              </div>
            ) : null}
          </div>
          {clubLeft.length && editable ? <ClubPartners eventId={eventId} partners={clubLeft} room={MAX_EVENT_PARTNERS - rows.length} wide /> : null}
        </>
      ) : (
        <>
          <MoneyRow eventId={eventId} rows={rows} groups={groups} />
          {noLogo.length && editable ? (
            <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-warn-bg px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="dc-small-medium text-dc-ink">{noLogo.length === 1 ? `${noLogo[0]!.name} has no logo yet` : `${noLogo.length} sponsors have no logo yet`}</p>
                <p className="dc-caption text-dc-text">The event page shows their name in text until one is added. Square logos work best (1080 × 1080).</p>
              </div>
              <DcButton size="sm" onClick={() => setEditing({ row: noLogo[0]!, kind: noLogo[0]!.kind })}>
                Add logo
              </DcButton>
            </div>
          ) : null}
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <DcPanel>
              <DcPanelHeader eyebrow="Sponsors" meta="in the order the page shows them" />
              {(["sponsor", "partner"] as const).map((kind) =>
                groups[kind].length ? (
                  <section key={kind} aria-label={KIND_WORDS[kind].Many}>
                    <h3 className="dc-caption border-y border-dc-line bg-dc-subtle px-5 py-2.5 uppercase tracking-[0.02em] text-dc-text first:border-t-0">
                      {KIND_WORDS[kind].Many} · {groups[kind].length}
                    </h3>
                    <ul className="flex flex-col divide-y divide-dc-line">
                      {groups[kind].map((row, i) => (
                        <PartnerRow key={row.id} eventId={eventId} row={row} index={i} ids={groups[kind].map((r) => r.id)} onEdit={() => setEditing({ row, kind: row.kind })} />
                      ))}
                    </ul>
                  </section>
                ) : null
              )}
            </DcPanel>
            <div className="flex flex-col gap-4">
              <WhereLogosShow />
              {clubLeft.length && editable ? <ClubPartners eventId={eventId} partners={clubLeft} room={MAX_EVENT_PARTNERS - rows.length} /> : null}
            </div>
          </div>
        </>
      )}

      {editing ? <PartnerSheet key={editing.row?.id ?? `new-${editing.kind}`} eventId={eventId} eventName={detail.name} editing={editing} groups={groups} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

/* ── Figures ──────────────────────────────────────────────────────────── */

function MoneyRow({ eventId, rows, groups }: { eventId: number; rows: EventPartner[]; groups: Record<PartnerKind, EventPartner[]> }) {
  const { can } = useAccess();
  const money = useFinance({ kind: "event", eventId }, {});
  const sponsorship = money.data?.income_by_category.find((c) => c.category === "sponsorship");
  const withLogo = rows.filter((r) => logoOf(r)).length;
  return (
    <div className={cn("grid grid-cols-2 gap-4", can.money && "xl:grid-cols-3 [&>*:first-child]:max-xl:col-span-2")}>
      {can.money ? (
        <DcKpiCard
          compact
          label="Sponsorship received"
          value={money.data ? rupees(sponsorship?.amount ?? 0) : "—"}
          caption={sponsorship?.count ? `${sponsorship.count} ${sponsorship.count === 1 ? "entry" : "entries"} in the event's money` : "Log it in Closeout › Money"}
          href={`${V2}/events/${eventId}/closeout`}
        />
      ) : null}
      <DcKpiCard compact label="Sponsors" value={String(groups.sponsor.length)} caption={`${withLogo} of ${rows.length} with a logo`} />
      <DcKpiCard compact label="Partners" value={String(groups.partner.length)} caption={`${MAX_EVENT_PARTNERS - rows.length} more can be added`} />
    </div>
  );
}

/* ── Rows ─────────────────────────────────────────────────────────────── */

const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function PartnerRow({ eventId, row, index, ids, onEdit }: { eventId: number; row: EventPartner; index: number; ids: number[]; onEdit: () => void }) {
  const { can } = useAccess();
  const order = useOrderEventPartners(eventId);
  const remove = useDeleteEventPartner(eventId);
  const ordering = useOrdering(eventId);
  const [confirm, setConfirm] = React.useState(false);
  const logo = logoOf(row);
  const line = [row.label?.trim() || null, hostOf(row.link), row.club_partner_id ? "from the club's partners" : null].filter(Boolean).join(" · ");
  const move = (by: -1 | 1) => {
    const next = moved(ids, index, by);
    if (next) order.mutate({ kind: row.kind, ids: next });
  };
  return (
    <li className="flex items-center gap-3 px-5 py-3.5">
      <LogoTile src={logo} name={row.name} size={40} className="rounded-dc-img border-dc-line" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <button type="button" onClick={onEdit} disabled={!can.edit_events} className="dc-small-medium truncate text-left text-dc-ink enabled:hover:underline">
          {row.name}
        </button>
        {line ? <span className="dc-caption truncate text-dc-text">{line}</span> : null}
      </span>
      <DcTag tone={logo ? "good" : "bad"} size="sm" className="shrink-0 max-sm:hidden">
        {logo ? "Logo in" : "No logo yet"}
      </DcTag>
      {can.edit_events ? (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={`More for ${row.name}`} className="inline-grid size-8 shrink-0 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken data-[state=open]:bg-dc-sunken">
                <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="dc w-52 rounded-dc-lg border border-dc-line bg-dc-bg p-1">
              <DropdownMenuItem className={ITEM} onClick={onEdit}>
                <PencilIcon className="size-4" strokeWidth={1.75} /> Edit
              </DropdownMenuItem>
              {row.link ? (
                <DropdownMenuItem className={ITEM} onClick={() => window.open(row.link!, "_blank", "noopener,noreferrer")}>
                  <ExternalLinkIcon className="size-4" strokeWidth={1.75} /> Open their link
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem className={ITEM} disabled={index === 0 || ordering} onClick={() => move(-1)}>
                <ArrowUpIcon className="size-4" strokeWidth={1.75} /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem className={ITEM} disabled={index === ids.length - 1 || ordering} onClick={() => move(1)}>
                <ArrowDownIcon className="size-4" strokeWidth={1.75} /> Move down
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={() => setConfirm(true)}>
                <Trash2Icon className="size-4" strokeWidth={1.75} /> Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <AlertDialog open={confirm} onOpenChange={setConfirm}>
            <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
              <AlertDialogHeader>
                <AlertDialogTitle className="dc-title-m text-dc-ink">Remove {row.name}?</AlertDialogTitle>
                <AlertDialogDescription className="dc-body text-dc-text">
                  Their logo leaves the event page and the app straight away.{row.club_partner_id ? " They stay on the club's partners." : ""}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep</AlertDialogCancel>
                <AlertDialogAction className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90" onClick={() => remove.mutate(row)}>
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </li>
  );
}

/* ── Rail ─────────────────────────────────────────────────────────────── */

function WhereLogosShow() {
  const rows: [string, string, boolean][] = [
    ["Event page", "Sponsors first, then partners, in this order", true],
    ["The app", "On the event, the same order", true],
    ["Tickets, screens, certificates", "Not automatic — place a logo in Designs & look", false],
  ];
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Where logos show" />
      <ul className="flex flex-col divide-y divide-dc-line">
        {rows.map(([title, body, on]) => (
          <li key={title} className="flex items-center gap-3 px-5 py-3">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="dc-small-medium text-dc-ink">{title}</span>
              <span className="dc-caption text-dc-text">{body}</span>
            </span>
            <DcTag tone={on ? "good" : "neutral"} dot={on} size="sm">
              {on ? "Shown" : "By hand"}
            </DcTag>
          </li>
        ))}
      </ul>
    </DcPanel>
  );
}

function ClubPartners({ eventId, partners, room, wide }: { eventId: number; partners: ClubPartner[]; room: number; wide?: boolean }) {
  const addFrom = useAddFromClubPartners(eventId);
  const [adding, setAdding] = React.useState<number | null>(null);
  const kindOf = (p: ClubPartner): PartnerKind => (/sponsor/i.test(p.role ?? "") ? "sponsor" : "partner");
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Your club's partners" meta="add in one click" />
      <ul className="flex flex-col divide-y divide-dc-line">
        {partners.map((p) => (
          <li key={p.id} className={cn("flex items-center gap-3 py-3", wide ? "px-5" : "px-5")}>
            <LogoTile src={pickImage(p.logo, [...LOGO_SIZES])} name={p.name} size={40} className="rounded-dc-img border-dc-line" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="dc-small-medium truncate text-dc-ink">{p.name}</span>
              {p.role || p.since ? <span className="dc-caption truncate text-dc-text">{[p.role, p.since ? `since ${p.since}` : null].filter(Boolean).join(" · ")}</span> : null}
            </span>
            <DcButton
              size="sm"
              disabled={room <= 0 || addFrom.isPending}
              onClick={() => {
                setAdding(p.id);
                addFrom.mutate({ kind: kindOf(p), ids: [p.id] }, { onSettled: () => setAdding(null) });
              }}
            >
              {adding === p.id ? "Adding…" : `Add as ${KIND_WORDS[kindOf(p)].one}`}
            </DcButton>
          </li>
        ))}
      </ul>
    </DcPanel>
  );
}

/* ── Add or edit (F32.3) ──────────────────────────────────────────────── */

function PartnerSheet({ eventId, eventName, editing, groups, onClose }: { eventId: number; eventName: string; editing: Editing; groups: Record<PartnerKind, EventPartner[]>; onClose: () => void }) {
  const row = editing.row;
  const create = useCreateEventPartner(eventId);
  const update = useUpdateEventPartner(eventId);
  const upload = useUploadEventPartnerLogo(eventId);
  const [kind, setKind] = React.useState<PartnerKind>(editing.kind);
  const [name, setName] = React.useState(row?.name ?? "");
  const [label, setLabel] = React.useState(row?.label ?? "");
  const [link, setLink] = React.useState(row?.link ?? "");
  const [file, setFile] = React.useState<File | null>(null);
  const pick = usePick((f) => setFile(f), "logo");
  const [error, setError] = React.useState<{ field: "name" | "label" | "link"; message: string } | null>(null);
  const busy = create.isPending || update.isPending || upload.isPending || pick.preparing;
  const current = pick.preview ?? (row ? logoOf(row) : null);

  const save = async () => {
    const parsed = partnerDraftSchema.safeParse({ name, label, link });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return setError({ field: (issue?.path[0] as "name" | "label" | "link") ?? "name", message: issue?.message ?? "Check this" });
    }
    setError(null);
    // A refusal is toasted by the mutation; the sheet stays open for another try.
    const saved = row
      ? await update.mutateAsync({ id: row.id, patch: { ...parsed.data, ...(kind !== row.kind ? { kind } : {}) } }).catch(() => null)
      : await create.mutateAsync({ kind, form: parsed.data }).catch(() => null);
    if (!saved) return;
    // It exists now, so the sheet closes even if the logo is refused (toasted too): a second Add would list it twice.
    if (file) await upload.mutateAsync({ id: saved.id, file }).catch(() => null);
    toast.success(row ? `${parsed.data.name} saved` : `${parsed.data.name} added`, { description: "It shows on the event page now." });
    onClose();
  };

  const err = (f: "name" | "label" | "link") => (error?.field === f ? error.message : undefined);
  const count = (k: PartnerKind) => groups[k].filter((r) => r.id !== row?.id).length;

  return (
    <Sheet open onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 sm:max-w-[470px]">
        <SheetHeader className="border-b border-dc-line px-6 py-5">
          <SheetTitle className="dc-title-m text-dc-ink">{row ? `Edit ${row.name}` : `Add a ${KIND_WORDS[kind].one}`}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">{eventName}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <DcField label="Name" htmlFor="p-name" error={err("name")}>
            <input id="p-name" className={dcInput} value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder="Arka Robotics" autoFocus={!row} />
          </DcField>
          <div className="flex flex-col gap-2">
            <span className="dc-small-medium text-dc-ink">Logo</span>
            <button
              type="button"
              onClick={pick.open}
              className="flex min-h-[88px] items-center gap-4 rounded-dc-lg border border-dashed border-dc-line-hover bg-dc-subtle px-4 py-3 text-left hover:border-dc-accent-line"
            >
              {current ? <LogoTile src={current} name={name} size={64} className="rounded-dc-img border-dc-line" /> : null}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="dc-small-medium text-dc-ink">{current ? "Change the logo" : "Add their logo"}</span>
                <span className="dc-caption text-dc-text">Square works best (1080 × 1080) · shown whole on a white tile</span>
              </span>
            </button>
            {pick.input}
          </div>
          <div className="flex flex-col gap-2">
            <span className="dc-small-medium text-dc-ink">They are a</span>
            <div className="grid grid-cols-2 gap-3">
              <DcChoiceCard on={kind === "sponsor"} title="Sponsor" body={`Listed first · ${count("sponsor")} so far`} onClick={() => setKind("sponsor")} />
              <DcChoiceCard on={kind === "partner"} title="Partner" body={`After sponsors · ${count("partner")} so far`} onClick={() => setKind("partner")} />
            </div>
          </div>
          <DcField label={<>Label<DcLabelNote>optional</DcLabelNote></>} htmlFor="p-label" hint="Under their logo on the page — a tier or what they give" error={err("label")}>
            <input id="p-label" className={dcInput} value={label} maxLength={LABEL_MAX} onChange={(e) => setLabel(e.target.value)} placeholder={kind === "sponsor" ? "Title sponsor" : "Venue partner"} />
          </DcField>
          <DcField label={<>Link<DcLabelNote>optional</DcLabelNote></>} htmlFor="p-link" hint="Their logo opens it" error={err("link")}>
            <input id="p-link" className={dcInput} value={link} maxLength={LINK_MAX + 20} inputMode="url" onChange={(e) => setLink(e.target.value)} placeholder="https://arka.in" />
          </DcField>
        </div>
        <div className="flex items-center gap-2 border-t border-dc-line px-6 py-4">
          <p className="dc-caption min-w-0 flex-1 text-dc-muted">Shows on the event page as soon as it saves</p>
          <DcButton tone="ghost" onClick={onClose}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : row ? "Save" : `Add ${KIND_WORDS[kind].one}`}
          </DcButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}

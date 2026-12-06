"use client";

/**
 * Promotion › Links (Figma F7.1–F7.4, F7.6).
 *
 * The event's tracking links: one short link per place it's shared, each
 * counting who opened it and who registered after. Summary figures, every
 * link with its clicks, registrations and conversion, one link opened in
 * the side panel (days, devices, its tags, QR, rename, retire), and a new
 * link made in the same panel. All of it is the current links API.
 *
 * Not in the product (PARITY G55–G57): choosing the short code, pausing a
 * link (retiring is permanent), and per-guest "who each link brought" (F7.6).
 */

import * as React from "react";
import { CopyIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, QrCodeIcon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import { PERIODS, Qr, SOURCES, linkFormSchema, sourceLabel, useCreateLink, useDeleteLink, useLinkDetail, useLinksOverview, useUpdateLink, type LinkRow, type LinkScope } from "@/features/links";

import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcBars, DcBarRow } from "../ui/blocks";
import { DcField, DcLabelNote, dcInput } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcSelect, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const shortOf = (url: string) => url.replace(/^https?:\/\//, "");
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const created = (iso: string) => `Created ${dayFmt.format(new Date(iso))}`;
/** A link that's been opened enough to judge, converting poorly next to the rest. */
const weak = (l: LinkRow, avg: number) => l.clicks >= 30 && l.rate < Math.max(8, avg / 2);

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Link copied", { description: shortOf(text) });
  } catch {
    toast.error("Couldn't copy — select the link and copy it");
  }
}

/** The table as a CSV file, from what's on screen. */
function downloadCsv(name: string, rows: LinkRow[]) {
  const head = ["Link", "Where", "Short link", "Clicks", "Registered", "Converts %", "Created"];
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const body = rows.map((l) => [l.name, sourceLabel(l.utm_source), l.url, l.clicks, l.conversions, l.rate, l.created_at.slice(0, 10)].map(cell).join(","));
  const blob = new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name.replace(/[^\w-]+/g, "-").toLowerCase()}-links.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ── Page ─────────────────────────────────────────────────────────────── */

type Panel = { kind: "detail"; id: string } | { kind: "new" } | null;

export function DcEventPromotionLinks({ eventId, open }: { eventId: number; open?: "new" | string }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Links" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body eventId={eventId} name={d.name} slug={d.slug ?? null} start={open === "new" ? { kind: "new" } : open ? { kind: "detail", id: open } : null} />
    </div>
  );
}

function Body({ eventId, name, slug, start }: { eventId: number; name: string; slug: string | null; start: Panel }) {
  const scope: LinkScope = React.useMemo(() => ({ kind: "event", eventId }), [eventId]);
  const { can } = useAccess();
  const [days, setDays] = React.useState(30);
  const overview = useLinksOverview(scope, days);
  const [panel, setPanel] = React.useState<Panel>(start);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const panelKey = panel ? (panel.kind === "new" ? "new" : panel.id) : null;
  // Below the two-column width the panel sits under the list: bring it into view when it opens.
  React.useEffect(() => {
    if (panelKey && window.innerWidth < 1280) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [panelKey]);
  const o = overview.data;
  if (overview.isPending) return <DcSkeletonPage />;
  if (overview.isError || !o) return <DcErrorState onRetry={() => overview.refetch()} />;

  const rows = [...o.links].sort((a, b) => b.conversions - a.conversions || b.clicks - a.clicks);
  const avg = o.totals.rate;
  const editable = can.edit_events;
  const period = PERIODS.find((p) => p.value === days)?.label ?? `Last ${days} days`;
  const best = o.totals.best_link;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Links</h2>
          <p className="dc-small text-dc-text">{period} · every link opens the same event page</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DcSelect<number> label="Period" value={days} onChange={setDays} options={PERIODS.map((p) => ({ value: p.value, label: p.label }))} />
          {rows.length ? <DcButton onClick={() => downloadCsv(name, rows)}>Download CSV</DcButton> : null}
          {editable && panel?.kind !== "new" ? (
            <DcButton tone="accent" icon={PlusIcon} onClick={() => setPanel({ kind: "new" })}>
              New link
            </DcButton>
          ) : null}
        </div>
      </div>

      {rows.length === 0 && panel?.kind !== "new" ? (
        <Empty onNew={editable ? () => setPanel({ kind: "new" }) : undefined} direct={o.untracked.conversions} />
      ) : (
        <>
          {panel ? null : (
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <DcKpiCard compact label="Clicks" value={n(o.totals.clicks)} caption={period} />
              <DcKpiCard
          compact
                label="Registered via links"
                value={n(o.totals.conversions)}
                caption={o.untracked.total ? `${o.totals.share_of_all}% of all ${n(o.untracked.total)} registrations` : "No registrations yet"}
              />
              <DcKpiCard compact label="Top link" value={best ? sourceLabel(best.source) : "—"} caption={best ? `${best.name} · ${n(best.conversions)} registrations · ${best.rate}% convert` : "Nothing registered by a link yet"} />
              <DcKpiCard compact label="Direct" value={n(o.untracked.conversions)} caption="Came without a named link" />
            </div>
          )}

          <div className={cn("grid grid-cols-1 items-start gap-4", panel && "xl:grid-cols-[minmax(0,1fr)_420px]")}>
            <LinksTable rows={rows} avg={avg} compact={Boolean(panel)} selected={panel?.kind === "detail" ? panel.id : null} scope={scope} onOpen={(id) => setPanel({ kind: "detail", id })} editable={editable} />
            <div ref={panelRef} className={cn("scroll-mt-4 xl:sticky xl:top-5", !panel && "hidden")}>
            {panel?.kind === "detail" ? (
              <DetailPanel key={panel.id} scope={scope} row={rows.find((r) => r.id === panel.id)} days={days} editable={editable} onClose={() => setPanel(null)} />
            ) : panel?.kind === "new" ? (
              <NewLinkPanel scope={scope} slug={slug} onClose={() => setPanel(null)} onMade={(id) => setPanel({ kind: "detail", id })} />
            ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Empty({ onNew, direct }: { onNew?: () => void; direct: number }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-dc-xl border border-dashed border-dc-line px-5 py-12 text-center">
      <p className="dc-title-m text-dc-ink">No links yet</p>
      <p className="dc-body max-w-[460px] text-dc-text">
        Make a short link for each place you share the event — the WhatsApp group, your Instagram bio, a partner college — and see which one brings people in.
        {direct ? ` ${n(direct)} people registered so far without one.` : ""}
      </p>
      {onNew ? (
        <DcButton tone="accent" icon={PlusIcon} onClick={onNew}>
          New link
        </DcButton>
      ) : null}
    </div>
  );
}

/* ── Table ────────────────────────────────────────────────────────────── */

const TH = "dc-caption px-3 py-2.5 text-left font-normal uppercase tracking-[0.02em] text-dc-text first:pl-5 last:pr-5";
const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function LinksTable({ rows, avg, compact, selected, scope, onOpen, editable }: { rows: LinkRow[]; avg: number; compact: boolean; selected: string | null; scope: LinkScope; onOpen: (id: string) => void; editable: boolean }) {
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">All links</h3>
        <span className="dc-small text-dc-muted">
          {rows.length} {rows.length === 1 ? "link" : "links"} · most registrations first
        </span>
      </header>
      <table className="w-full border-collapse">
        <thead className="border-b border-dc-line bg-dc-subtle max-md:hidden">
          <tr>
            <th className={TH}>Link</th>
            {compact ? null : <th className={cn(TH, "w-[120px] max-lg:hidden")}>Where</th>}
            {compact ? null : <th className={cn(TH, "max-xl:hidden")}>Short link</th>}
            {compact ? null : <th className={cn(TH, "w-20 text-right")}>Clicks</th>}
            <th className={cn(TH, "w-24 text-right")}>Registered</th>
            <th className={cn(TH, "w-24 text-right")}>Converts</th>
            {compact ? null : (
              <th className={cn(TH, "w-14")}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-dc-line">
          {rows.map((l) => (
            <tr key={l.id} onClick={() => onOpen(l.id)} className={cn("cursor-pointer hover:bg-dc-subtle", selected === l.id && "bg-dc-accent-soft hover:bg-dc-accent-soft")}>
              <td className="px-3 py-3 pl-5">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="dc-small-medium text-dc-ink">{l.name}</span>
                  <span className="dc-caption text-dc-text">
                    {compact ? `${sourceLabel(l.utm_source)} · ${n(l.clicks)} clicks` : created(l.created_at)}
                    {!compact ? <span className="lg:hidden"> · {sourceLabel(l.utm_source)}</span> : null}
                  </span>
                  <span className="dc-caption text-dc-ink md:hidden">
                    {n(l.clicks)} clicks · {n(l.conversions)} registered{l.clicks ? ` · ${l.rate}%` : ""}
                  </span>
                </span>
              </td>
              {compact ? null : (
                <td className="px-3 py-3 max-lg:hidden">
                  <DcTag tone="neutral" dot={false}>
                    {sourceLabel(l.utm_source)}
                  </DcTag>
                </td>
              )}
              {compact ? null : <td className="dc-mono px-3 py-3 text-dc-text max-xl:hidden">{shortOf(l.url)}</td>}
              {compact ? null : <td className="dc-small px-3 py-3 text-right text-dc-ink tabular-nums max-md:hidden">{n(l.clicks)}</td>}
              <td className="dc-small px-3 py-3 text-right text-dc-ink tabular-nums max-md:hidden">{n(l.conversions)}</td>
              <td className={cn("px-3 py-3 text-right max-md:hidden", compact && "pr-5")}>
                {l.clicks === 0 ? (
                  <span className="dc-small text-dc-muted">—</span>
                ) : weak(l, avg) ? (
                  <DcTag tone="warn" size="sm">
                    {l.rate}%
                  </DcTag>
                ) : (
                  <span className="dc-small text-dc-text tabular-nums">{l.rate}%</span>
                )}
              </td>
              {compact ? null : (
                <td className="px-3 py-3 pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                  <RowMenu link={l} scope={scope} onOpen={() => onOpen(l.id)} editable={editable} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">A registration counts for the last link the guest opened before signing up.</p>
    </DcPanel>
  );
}

function RowMenu({ link, scope, onOpen, editable }: { link: LinkRow; scope: LinkScope; onOpen: () => void; editable: boolean }) {
  const [retiring, setRetiring] = React.useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`More for ${link.name}`} className="inline-grid size-8 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken data-[state=open]:bg-dc-sunken">
            <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dc w-48 rounded-dc-lg border border-dc-line bg-dc-bg p-1">
          <DropdownMenuItem className={ITEM} onClick={() => void copy(link.url)}>
            <CopyIcon className="size-4" strokeWidth={1.75} /> Copy link
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} onClick={onOpen}>
            <PencilIcon className="size-4" strokeWidth={1.75} /> Open details
          </DropdownMenuItem>
          {editable ? (
            <>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={() => setRetiring(true)}>
                <Trash2Icon className="size-4" strokeWidth={1.75} /> Retire
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {retiring ? <RetireDialog link={link} scope={scope} onClose={() => setRetiring(false)} /> : null}
    </>
  );
}

function RetireDialog({ link, scope, onClose, onDone }: { link: { id: string; name: string }; scope: LinkScope; onClose: () => void; onDone?: () => void }) {
  const remove = useDeleteLink(scope);
  return (
    <AlertDialog open onOpenChange={(o) => (o ? null : onClose())}>
      <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
        <AlertDialogHeader>
          <AlertDialogTitle className="dc-title-m text-dc-ink">Retire “{link.name}”?</AlertDialogTitle>
          <AlertDialogDescription className="dc-body text-dc-text">
            The short link stops counting and leaves this list. Anyone who opens it still reaches the event page, and what it already brought stays counted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep it</AlertDialogCancel>
          <AlertDialogAction className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90" onClick={() => remove.mutate({ id: link.id }, { onSuccess: onDone })}>
            Retire
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ── One link (F7.3) ──────────────────────────────────────────────────── */

function DetailPanel({ scope, row, days, editable, onClose }: { scope: LinkScope; row: LinkRow | undefined; days: number; editable: boolean; onClose: () => void }) {
  const detail = useLinkDetail(scope, row?.id ?? null, days);
  const update = useUpdateLink(scope);
  const [renaming, setRenaming] = React.useState(false);
  const [name, setName] = React.useState(row?.name ?? "");
  const [qr, setQr] = React.useState(false);
  const [retiring, setRetiring] = React.useState(false);
  if (!row) return null;
  const d = detail.data;
  const series = d?.series ?? [];
  const peak = series.reduce<{ date: string; clicks: number } | null>((m, s) => (!m || s.clicks > m.clicks ? s : m), null);
  const devTotal = (d?.devices ?? []).reduce((a, x) => a + x.clicks, 0);
  const tags = [`utm_source=${row.utm_source}`, `utm_medium=${row.utm_medium}`, row.utm_campaign ? `utm_campaign=${row.utm_campaign}` : null, row.utm_content ? `utm_content=${row.utm_content}` : null].filter(Boolean);

  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">Link details</h3>
        <span className="dc-small text-dc-muted">{created(row.created_at)}</span>
        <button type="button" onClick={onClose} className="dc-small-medium text-dc-link hover:underline">
          Close
        </button>
      </header>
      <div className="flex flex-col gap-5 px-5 py-5">
        <div className="flex items-start gap-3">
          {renaming ? (
            <form
              className="flex min-w-0 flex-1 gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                update.mutate({ id: row.id, patch: { name: name.trim() } }, { onSuccess: () => setRenaming(false) });
              }}
            >
              <input className={cn(dcInput, "h-9")} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Link name" />
              <DcButton size="sm" tone="accent" type="submit" disabled={update.isPending}>
                Save
              </DcButton>
            </form>
          ) : (
            <h4 className="dc-title-m min-w-0 flex-1 text-dc-ink">{row.name}</h4>
          )}
          {!renaming ? (
            <DcTag tone={row.clicks ? "good" : "neutral"} size="sm">
              {row.clicks ? "Active" : "Not opened yet"}
            </DcTag>
          ) : null}
        </div>
        <div className="flex items-center gap-2 rounded-dc-lg bg-dc-sunken py-2 pr-2 pl-3">
          <span className="dc-mono min-w-0 flex-1 truncate text-dc-ink">{shortOf(row.url)}</span>
          <DcButton size="sm" icon={CopyIcon} onClick={() => void copy(row.url)}>
            Copy
          </DcButton>
          <DcButton size="sm" icon={QrCodeIcon} onClick={() => setQr(true)}>
            QR
          </DcButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            ["Clicks", n(row.clicks)],
            ["Registered", n(row.conversions)],
            ["Converts", row.clicks ? `${row.rate}%` : "—"],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 rounded-dc-lg border border-dc-line px-3 py-2.5">
              <span className="dc-caption text-dc-text">{k}</span>
              <span className="dc-title-m text-dc-ink tabular-nums">{v}</span>
            </div>
          ))}
        </div>
        {series.length ? (
          <div className="flex flex-col gap-2">
            <span className="dc-small-medium text-dc-ink">Clicks per day</span>
            <DcBars values={series.map((s) => s.clicks)} label={`Clicks per day for ${row.name}`} height={64} className="gap-1" />
            <div className="dc-caption flex justify-between text-dc-muted">
              <span>{dayFmt.format(new Date(series[0]!.date))}</span>
              {peak && peak.clicks ? (
                <span>
                  Peak {dayFmt.format(new Date(peak.date))} · {n(peak.clicks)}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}
        {devTotal ? (
          <div className="flex flex-col gap-2">
            <span className="dc-small-medium text-dc-ink">Where clicks came from</span>
            {(d?.devices ?? []).map((x) => (
              <DcBarRow key={x.device} label={x.device} value={`${Math.round((x.clicks / devTotal) * 100)}%`} share={x.clicks / devTotal} />
            ))}
          </div>
        ) : null}
        <div className="flex flex-col gap-1">
          <span className="dc-small-medium text-dc-ink">Tracking tags</span>
          <span className="dc-mono text-[12px] break-all text-dc-text">{tags.join(" · ")}</span>
        </div>
        {editable ? (
          <div className="flex flex-wrap gap-2">
            <DcButton size="sm" onClick={() => (setName(row.name), setRenaming((r) => !r))}>
              {renaming ? "Cancel" : "Rename"}
            </DcButton>
            <DcButton size="sm" tone="ghost" onClick={() => setRetiring(true)}>
              Retire
            </DcButton>
          </div>
        ) : null}
      </div>
      <Dialog open={qr} onOpenChange={setQr}>
        <DialogContent className="dc max-w-sm rounded-dc-modal border-dc-line bg-dc-bg">
          <DialogHeader>
            <DialogTitle className="dc-title-m text-dc-ink">{row.name}</DialogTitle>
          </DialogHeader>
          <Qr url={row.url} code={row.code} size={200} />
        </DialogContent>
      </Dialog>
      {retiring ? <RetireDialog link={row} scope={scope} onClose={() => setRetiring(false)} onDone={onClose} /> : null}
    </DcPanel>
  );
}

/* ── New link (F7.4) ──────────────────────────────────────────────────── */

const PICKS = SOURCES.filter((s) => ["whatsapp", "instagram", "linkedin", "email", "poster_qr", "website", "other"].includes(s.value));

function NewLinkPanel({ scope, slug, onClose, onMade }: { scope: LinkScope; slug: string | null; onClose: () => void; onMade: (id: string) => void }) {
  const create = useCreateLink(scope);
  const [name, setName] = React.useState("");
  const [source, setSource] = React.useState<string>("whatsapp");
  const [other, setOther] = React.useState("");
  const [tags, setTags] = React.useState(false);
  const [campaign, setCampaign] = React.useState(slug ?? "");
  const [content, setContent] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const pick = SOURCES.find((s) => s.value === source);
  const utmSource = source === "other" ? other.trim().toLowerCase().replace(/\s+/g, "_") : source;
  const medium = pick?.medium ?? "other";

  const submit = () => {
    const parsed = linkFormSchema.safeParse({ name, utm_source: utmSource, utm_medium: medium, utm_campaign: campaign, utm_content: content });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the link");
    setError(null);
    create.mutate(
      { form: parsed.data },
      {
        onSuccess: (made) => {
          toast.success("Link made", { description: shortOf(made.url) });
          void copy(made.url);
          onMade(made.id);
        },
      }
    );
  };

  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow text-dc-muted">New link</h3>
      </header>
      <div className="flex flex-col gap-4 px-5 py-5">
        <DcField label="Name" htmlFor="l-name" hint="Only your team sees this.">
          <input id="l-name" className={dcInput} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Instagram story — 14 Dec" autoFocus />
        </DcField>
        <div className="flex flex-col gap-2">
          <span className="dc-small-medium text-dc-ink">Where you&apos;ll share it</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Where you'll share it">
            {PICKS.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={source === s.value}
                onClick={() => setSource(s.value)}
                className={cn("dc-small h-9 rounded-full border px-3.5", source === s.value ? "border-dc-accent-line bg-dc-accent-soft text-dc-ink" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
              >
                {s.label}
              </button>
            ))}
          </div>
          {source === "other" ? <input className={dcInput} value={other} maxLength={60} onChange={(e) => setOther(e.target.value)} placeholder="Where, in a word — e.g. meetup" aria-label="Where you'll share it" /> : null}
        </div>
        <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-sunken px-3 py-2.5">
          <span className="dc-caption text-dc-text">Short link · made for you when you create it, and never changes</span>
        </div>
        <div className="flex items-start gap-3 rounded-dc-lg bg-dc-sunken px-3 py-2.5">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="dc-caption text-dc-text">Tracking tags · filled in for you</span>
            <span className="dc-mono text-[12px] break-all text-dc-ink">
              utm_source={utmSource || "…"} · utm_medium={medium}
              {campaign ? ` · utm_campaign=${campaign}` : ""}
            </span>
          </span>
          <button type="button" onClick={() => setTags((t) => !t)} className="dc-small-medium text-dc-link hover:underline">
            {tags ? "Done" : "Edit"}
          </button>
        </div>
        {tags ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <DcField label={<>Campaign<DcLabelNote>optional</DcLabelNote></>} htmlFor="l-campaign">
              <input id="l-campaign" className={dcInput} value={campaign} maxLength={80} onChange={(e) => setCampaign(e.target.value)} />
            </DcField>
            <DcField label={<>Content<DcLabelNote>optional</DcLabelNote></>} htmlFor="l-content">
              <input id="l-content" className={dcInput} value={content} maxLength={80} onChange={(e) => setContent(e.target.value)} placeholder="story-1" />
            </DcField>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="dc-small text-dc-bad-ink">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <DcButton tone="accent" disabled={create.isPending} onClick={submit}>
            {create.isPending ? "Making…" : "Create link"}
          </DcButton>
          <DcButton tone="ghost" onClick={onClose}>
            Cancel
          </DcButton>
        </div>
      </div>
    </DcPanel>
  );
}

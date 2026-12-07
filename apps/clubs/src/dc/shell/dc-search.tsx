"use client";

/**
 * Search everything — ⌘K (Figma F30.3). Opens from the top bar's search
 * field, the mobile search button, or ⌘K / Ctrl K anywhere.
 *
 * What it searches, all on the lists the dashboard already reads: guests of
 * the event you're in (registrations), the club's events, past guests (the
 * contacts retention kept), and the dashboard's own pages. Inside an event
 * "In this event" narrows to it; Tab widens to every event.
 *
 * "Help for this page" opens the help panel (F30.4).
 *
 * Not in the product (PARITY G135): actions from search (check in, resend a
 * ticket) and message search.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { qk } from "@moa/api";
import { cn, Dialog, DialogContent, DialogTitle } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useContacts } from "@/features/contacts/queries";
import { fetchClubEvents } from "@/features/events/api";
import { fetchRegistrations } from "@/features/registrations/api";

import { CLUB_GROUP, CLUB_SETTINGS, CLUB_TOP, V2, eventNav, type DcNavItem } from "./nav";

type Hit = { key: string; group: string; title: string; body?: string; href: string };
const dayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

function flatten(items: DcNavItem[], parent?: string): { label: string; href: string }[] {
  return items.flatMap((i) => [{ label: parent ? `${parent} › ${i.label}` : i.label, href: i.href }, ...(i.children ? flatten(i.children, i.label) : [])]);
}

export function DcSearch({ eventId }: { eventId: string | null }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("dc:search", show);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("dc:search", show);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return open ? <Palette eventId={eventId ? Number(eventId) : null} onClose={() => setOpen(false)} /> : null;
}

function Palette({ eventId, onClose }: { eventId: number | null; onClose: () => void }) {
  const router = useRouter();
  const { can } = useAccess();
  const [text, setText] = React.useState("");
  const [q, setQ] = React.useState("");
  const [inEvent, setInEvent] = React.useState(eventId != null);
  const [active, setActive] = React.useState(0);
  React.useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 200);
    return () => clearTimeout(t);
  }, [text]);
  const on = q.length >= 2;
  const scoped = inEvent && eventId != null;
  const gq = { eventId: eventId ?? 0, search: q, offset: 0, limit: 5 };
  const guests = useQuery({ queryKey: [...qk.events.registrations(gq.eventId), gq], queryFn: () => fetchRegistrations(gq), enabled: on && eventId != null });
  const eq = { search: q, scope: "all" as const, offset: 0, limit: 5 };
  const events = useQuery({ queryKey: qk.events.list(eq), queryFn: () => fetchClubEvents(eq), enabled: on && !scoped });
  const past = useContacts({ q }, 1, 5, on && !scoped && Boolean(can.contacts));

  const hits: Hit[] = [];
  if (on && eventId != null) {
    for (const r of guests.data?.items ?? []) {
      const name = r.full_name ?? r.name ?? "Guest";
      hits.push({
        key: `g${r.id}`,
        group: "Guests",
        title: name,
        body: [r.ticket_type_name ?? r.role, r.is_attended ? "in" : "not in yet"].filter(Boolean).join(" · "),
        href: `${V2}/events/${eventId}/guests?q=${encodeURIComponent(name)}&open=${r.id}`,
      });
    }
  }
  if (on && !scoped) {
    for (const e of events.data?.items ?? []) hits.push({ key: `e${e.id}`, group: "Events", title: e.name, body: e.event_datetime ? dayFmt.format(new Date(e.event_datetime)) : "No date yet", href: `${V2}/events/${e.id}` });
    for (const c of past.data?.items ?? []) hits.push({ key: `c${c.id}`, group: "Past guests", title: c.name, body: `${c.event_name} · ${c.attended ? "came" : "didn’t come"}`, href: `/contacts?q=${encodeURIComponent(c.name)}` });
  }
  const pages = [...flatten(eventId != null ? eventNav(eventId) : []), ...flatten([...CLUB_TOP, ...CLUB_GROUP, CLUB_SETTINGS])];
  const needle = q.toLowerCase();
  const seen = new Set<string>();
  for (const p of pages) {
    if (seen.has(p.href) || (needle && !p.label.toLowerCase().includes(needle))) continue;
    seen.add(p.href);
    if (hits.filter((h) => h.group === "Pages").length >= (needle ? 5 : 6)) break;
    hits.push({ key: `p${p.href}`, group: "Pages", title: p.label, href: p.href });
  }
  if (!needle || "help".includes(needle) || needle.startsWith("help")) hits.push({ key: "help", group: "Help", title: "Help for this page", body: "Answers, or ask the MyOtherApp team · ?", href: "#help" });
  if (on && eventId != null && scoped) hits.push({ key: "p-guests", group: "Pages", title: "Guests › Guest list", body: `Search “${q}” there`, href: `${V2}/events/${eventId}/guests?q=${encodeURIComponent(q)}` });

  const loading = on && ((eventId != null && guests.isFetching) || (!scoped && events.isFetching));
  const pick = (h: Hit | undefined) => {
    if (!h) return;
    onClose();
    if (h.href === "#help") document.dispatchEvent(new CustomEvent("dc:help"));
    else router.push(h.href);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(a + 1, hits.length - 1)));
    else if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
    else if (e.key === "Enter") (e.preventDefault(), pick(hits[active]));
    else if (e.key === "Tab" && eventId != null) (e.preventDefault(), setInEvent((v) => !v), setActive(0));
  };
  let last = "";

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dc top-[12vh] translate-y-0 gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[640px] [&>button]:hidden">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-3 border-b border-dc-line px-4 py-3">
          <SearchIcon className="size-4 shrink-0 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
          <input
            autoFocus
            value={text}
            onChange={(e) => (setText(e.target.value), setActive(0))}
            onKeyDown={key}
            placeholder={scoped ? "Search guests and pages in this event" : "Search events, guests and pages"}
            className="dc-body min-w-0 flex-1 bg-transparent text-dc-ink outline-none placeholder:text-dc-muted"
            aria-label="Search"
            role="combobox"
            aria-expanded="true"
            aria-controls="dc-search-list"
            aria-activedescendant={hits[active] ? `dc-hit-${active}` : undefined}
          />
          {eventId != null ? (
            <button type="button" onClick={() => setInEvent((v) => !v)} className="dc-caption shrink-0 rounded-full border border-dc-line bg-dc-sunken px-2.5 py-1 text-dc-text hover:border-dc-line-hover">
              {scoped ? "In this event" : "All events"}
            </button>
          ) : null}
        </div>
        <ul id="dc-search-list" role="listbox" className="max-h-[min(440px,60vh)] overflow-y-auto py-1">
          {hits.map((h, i) => {
            const head = h.group !== last ? h.group : null;
            last = h.group;
            return (
              <React.Fragment key={h.key}>
                {head ? <li className="dc-eyebrow px-4 pt-3 pb-1.5 text-dc-muted" role="presentation">{head}</li> : null}
                <li
                  id={`dc-hit-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(h)}
                  className={cn("flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5", i === active ? "bg-dc-accent-soft" : "")}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-small-medium truncate text-dc-ink">{h.title}</span>
                    {h.body ? <span className="dc-caption truncate text-dc-text">{h.body}</span> : null}
                  </span>
                  {i === active ? <kbd className="dc-mono rounded-full border border-dc-line bg-dc-bg px-1.5 text-[11px] text-dc-muted">↵</kbd> : null}
                </li>
              </React.Fragment>
            );
          })}
          {on && !loading && !hits.some((h) => h.group !== "Pages") ? <li className="dc-small px-4 py-4 text-dc-muted">No guests or events match “{q}”.</li> : null}
        </ul>
        <div className="dc-mono flex flex-wrap gap-x-4 gap-y-1 border-t border-dc-line px-4 py-2.5 text-[11px] text-dc-muted">
          <span>↑↓ move</span>
          <span>↵ open</span>
          {eventId != null ? <span>tab {scoped ? "all events" : "this event"}</span> : null}
          <span>esc close</span>
          {loading ? <span className="ml-auto">searching…</span> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

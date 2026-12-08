"use client";

/**
 * Figma's "Any club" filter (E1, SPL1, B1): an App Select look that opens a
 * server-searched list of clubs (every club can't be an <option>). Picking
 * one filters; "Any club" clears it.
 */

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { qk } from "@moa/api";
import { DcSearchField } from "@moa/dc";
import { Popover, PopoverContent, PopoverTrigger, cn } from "@moa/ui";

import { fetchClubs } from "@/features/clubs/api";

export interface PickedClub {
  id: number;
  name: string;
}

export function ClubSelect({ value, onChange, label = "Club", className }: { value: PickedClub | null; onChange: (c: PickedClub | null) => void; label?: string; className?: string }) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [search, setSearch] = React.useState("");
  React.useEffect(() => {
    const t = window.setTimeout(() => setSearch(text.trim()), 250);
    return () => window.clearTimeout(t);
  }, [text]);
  const query = { search, offset: 0, limit: 8 };
  const results = useQuery({ queryKey: [...qk.clubs.all, "select", query], queryFn: () => fetchClubs(query), enabled: open && search.length >= 2, staleTime: 30_000 });
  const pick = (c: PickedClub | null) => {
    onChange(c);
    setOpen(false);
    setText("");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={value ? `${label}: ${value.name}` : label}
          className={cn("dc-body relative inline-flex h-9 w-[180px] shrink-0 items-center rounded-dc-img border border-dc-line bg-dc-bg pr-9 pl-3 text-left text-dc-ink hover:border-dc-line-hover", className)}
        >
          <span className="truncate">{value?.name ?? "Any club"}</span>
          <ChevronDownIcon className="pointer-events-none absolute right-3 size-4 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="dc w-72 rounded-dc-xl border border-dc-line bg-dc-bg p-2 text-dc-ink">
        <DcSearchField value={text} onChange={setText} placeholder="Type a club’s name" label={`Find a ${label.toLowerCase()}`} />
        <ul className="mt-1 flex max-h-60 flex-col overflow-y-auto">
          <li>
            <button type="button" className="dc-small w-full rounded-dc-img px-2.5 py-1.5 text-left hover:bg-dc-sunken" onClick={() => pick(null)}>
              Any club
            </button>
          </li>
          {search.length < 2 ? null : results.isError ? (
            <li className="dc-caption px-2.5 py-1.5 text-dc-bad-ink">Couldn’t search the clubs.</li>
          ) : !results.data ? (
            <li className="dc-caption px-2.5 py-1.5 text-dc-muted">Looking…</li>
          ) : results.data.items.length === 0 ? (
            <li className="dc-caption px-2.5 py-1.5 text-dc-muted">No club by that name.</li>
          ) : (
            results.data.items.map((c) => (
              <li key={c.id}>
                <button type="button" className="flex w-full flex-col rounded-dc-img px-2.5 py-1.5 text-left hover:bg-dc-sunken" onClick={() => pick({ id: c.id, name: c.name })}>
                  <span className="dc-small truncate">{c.name}</span>
                  {c.org?.name || c.location_name ? <span className="dc-caption truncate text-dc-muted">{c.org?.name ?? c.location_name}</span> : null}
                </button>
              </li>
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

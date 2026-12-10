"use client";

/**
 * The page header's Export (CSV or Excel) for every v2 list: pages through
 * the same server list with the same filters (capped by fetchAllPages), so
 * the file holds what the filters show. Only for roles with export_data.
 */

import * as React from "react";
import { EXPORT_CHOICE_LABEL, EXPORT_FORMATS, downloadCsv, downloadXlsx, fetchAllPages, timestampedName, toCsv, type CsvColumn, type ExportFormat } from "@moa/app-kit";
import { DcButton } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, toast } from "@moa/ui";

import { useCanV2 } from "./role-limit";

export function ListExport<T>({
  filename,
  columns,
  fetchPage,
  disabled,
  tone,
}: {
  filename: string;
  columns: readonly CsvColumn<T>[];
  fetchPage: (offset: number, limit: number) => Promise<{ items: T[]; total?: number | null }>;
  disabled?: boolean;
  /** Figma draws most list headers' Export as the ghost App Button (OR1, PL1, CLL1). */
  /** "link": a panel header's green Export (S6). */
  tone?: "secondary" | "ghost" | "link";
}) {
  const allowed = useCanV2("export_data");
  const [busy, setBusy] = React.useState(false);
  if (!allowed) return null;

  async function run(format: ExportFormat) {
    if (busy) return;
    setBusy(true);
    try {
      const { rows, truncated } = await fetchAllPages(fetchPage);
      if (rows.length === 0) {
        toast.info("Nothing to export with these filters");
        return;
      }
      if (format === "xlsx") await downloadXlsx(timestampedName(filename, "xlsx"), rows, columns, { sheet: filename.charAt(0).toUpperCase() + filename.slice(1) });
      else downloadCsv(timestampedName(filename), toCsv(rows, columns));
      if (truncated) toast.warning(`Exported the first ${rows.length.toLocaleString("en-IN")} rows. Narrow the filters to get the rest.`);
      else toast.success(`Exported ${rows.length.toLocaleString("en-IN")} rows`);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  // Figma's App Button (secondary, md) "Export"; the menu picks Excel or CSV.
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled || busy}>
        {tone === "link" ? (
          <button type="button" disabled={disabled || busy} className="dc-small-medium whitespace-nowrap text-dc-link hover:underline disabled:opacity-50">
            {busy ? "Exporting…" : "Export"}
          </button>
        ) : (
          <DcButton tone={tone} disabled={disabled || busy}>{busy ? "Exporting…" : "Export"}</DcButton>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dc min-w-48 rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
        {EXPORT_FORMATS.map((f) => (
          <DropdownMenuItem key={f} onSelect={() => void run(f)} data-format={f}>
            {EXPORT_CHOICE_LABEL[f]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

/**
 * The page header's Export (CSV or Excel) for every v2 list: pages through
 * the same server list with the same filters (capped by fetchAllPages), so
 * the file holds what the filters show. Only for roles with export_data.
 */

import * as React from "react";
import { ExportMenu, downloadCsv, downloadXlsx, fetchAllPages, timestampedName, toCsv, type CsvColumn, type ExportFormat } from "@moa/app-kit";
import { toast } from "@moa/ui";

import { useCanV2 } from "./role-limit";

export function ListExport<T>({
  filename,
  columns,
  fetchPage,
  disabled,
}: {
  filename: string;
  columns: readonly CsvColumn<T>[];
  fetchPage: (offset: number, limit: number) => Promise<{ items: T[]; total?: number | null }>;
  disabled?: boolean;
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

  return <ExportMenu variant="ghost" busy={busy} disabled={disabled} onExport={(f) => void run(f)} />;
}

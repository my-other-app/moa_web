/**
 * Several files saved as one .zip, built in the browser. fflate is loaded on
 * the click, so it stays out of every page's bundle.
 */
import { saveBlob } from "./export-format";

export interface ZipEntry {
  name: string;
  data: Uint8Array | string;
}

export async function saveZip(entries: readonly ZipEntry[], filename: string): Promise<void> {
  const { strToU8, zipSync } = await import("fflate");
  const files: Record<string, Uint8Array> = {};
  for (const e of entries) files[e.name] = typeof e.data === "string" ? strToU8(e.data) : e.data;
  const zipped = zipSync(files, { level: 0 });
  saveBlob(new Blob([zipped as BlobPart], { type: "application/zip" }), filename.endsWith(".zip") ? filename : `${filename}.zip`);
}

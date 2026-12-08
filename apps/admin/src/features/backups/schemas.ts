import { z } from "zod";

export const backupSchema = z.object({
  name: z.string(),
  size_bytes: z.number(),
  created_at: z.string(),
  /* D24 (backend batch 6): kept by the nightly prune, refused by DELETE. Undefined on an older server (no pin button). */
  pinned: z.boolean().nullish().catch(null),
});

export const NIGHTLY_STATES = ["ok", "failed", "late", "never"] as const;
export type NightlyState = (typeof NIGHTLY_STATES)[number];

/** D24 (batch 6): the last scheduled run, from BACKUP_DIR/.last-nightly.json. */
export const nightlySchema = z.object({
  state: z.enum(NIGHTLY_STATES).catch("never"),
  last_run_at: z.string().nullish().catch(null),
  last_ok_at: z.string().nullish().catch(null),
  size_bytes: z.coerce.number().nullish().catch(null),
  last_ok_size_bytes: z.coerce.number().nullish().catch(null),
  error: z.string().nullish().catch(null),
});
export type Nightly = z.infer<typeof nightlySchema>;

export const backupListSchema = z.object({
  items: z.array(backupSchema).default([]),
  directory: z.string(),
  is_offsite: z.boolean().default(false),
  nightly: nightlySchema.nullish().catch(null),
});

export type Backup = z.infer<typeof backupSchema>;
export type BackupList = z.infer<typeof backupListSchema>;

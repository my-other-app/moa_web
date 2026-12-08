"use client";

/**
 * My security (SEC1) and the sign-in doors' calls. Everything here is on
 * endpoints the backend has (origin/master d74236f):
 *
 *   GET  /auth/2fa                       two-factor on/off + recovery codes left
 *   POST /auth/2fa/setup | enable        enrolment (A0.3)
 *   POST /auth/2fa/recovery-codes        a fresh set for a current code
 *   POST /auth/2fa/disable               off, for a current code
 *   POST /auth/change-password           old + new
 *   GET  /auth/security/overview         sessions with device and place (D25)
 *   DELETE /auth/sessions/{id}           one session
 *   DELETE /auth/sessions                every session, this one too
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

export const TOTP_KEY = ["2fa"] as const;
export const OVERVIEW_KEY = ["auth", "security", "overview"] as const;

/** Owner decision (8 Dec): 10 backup codes. The backend makes 8 until its change lands (app/api/auth/totp.py). */
export const RECOVERY_CODE_COUNT = 10;
/** Owner decision (8 Dec): at least 12 characters (Figma). The backend's MIN_ADMIN_PASSWORD moves from 10. */
export const MIN_ADMIN_PASSWORD = 12;

/** No defaults on purpose: a status that failed to parse is an error, never "off" (audit defect). */
export const totpStatusSchema = z.object({
  enabled: z.boolean(),
  recovery_codes_remaining: z.number(),
  // Backend batch 2 (waits on deploy); null for accounts unchanged since.
  two_factor_enabled_at: z.string().nullish(),
  password_changed_at: z.string().nullish(),
});
export type TotpStatus = z.infer<typeof totpStatusSchema>;

const codesSchema = z.object({ enabled: z.boolean(), recovery_codes: z.array(z.string()) });

export const securitySessionSchema = z.object({
  id: z.string(),
  device: z.string().catch("Unknown device"),
  kind: z.string().nullish(),
  place: z.string().nullish(),
  ip_address: z.string().nullish(),
  created_at: z.string().nullish(),
  last_seen_at: z.string().nullish(),
  current: z.boolean().catch(false),
});
export type SecuritySession = z.infer<typeof securitySessionSchema>;
const overviewSchema = z.object({ sessions: z.array(securitySessionSchema) });

export const trustedDeviceSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  device: z.string().nullish(),
  kind: z.string().nullish(),
  ip_address: z.string().nullish(),
  created_at: z.string().nullish(),
  last_used_at: z.string().nullish(),
  expires_at: z.string().nullish(),
  this_device: z.boolean().catch(false),
});
export type TrustedDevice = z.infer<typeof trustedDeviceSchema>;
const trustedSchema = z.object({ items: z.array(trustedDeviceSchema), trust_days: z.number().catch(30) });
export const TRUSTED_KEY = ["auth", "security", "trusted-devices"] as const;

/** Computers that skip the code step (backend batch 2); null on a server without them. */
export function useTrustedDevices() {
  return useQuery({
    queryKey: TRUSTED_KEY,
    queryFn: () => nullIfRouteMissing(async () => trustedSchema.parse(await api.get<unknown>("/api/v1/auth/security/trusted-devices"))),
    retry: 1,
  });
}

export function useForgetDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string | "all") => api.del<unknown>(id === "all" ? "/api/v1/auth/security/trusted-devices" : `/api/v1/auth/security/trusted-devices/${encodeURIComponent(id)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: TRUSTED_KEY }),
  });
}

/** "4 Jan 2025" in India time; null when absent. */
export function dayOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
}

export function useTotp() {
  return useQuery({ queryKey: TOTP_KEY, queryFn: async () => totpStatusSchema.parse(await api.get<unknown>("/api/v1/auth/2fa")), retry: 1 });
}

export function useMySessions() {
  return useQuery({
    queryKey: OVERVIEW_KEY,
    queryFn: async () => overviewSchema.parse(await api.get<unknown>("/api/v1/auth/security/overview")).sessions,
    retry: 1,
  });
}

export function useNewRecoveryCodes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => codesSchema.parse(await api.post<unknown>("/api/v1/auth/2fa/recovery-codes", { code })).recovery_codes,
    onSuccess: () => qc.invalidateQueries({ queryKey: TOTP_KEY }),
  });
}

export function useTurnOffTotp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => api.post<unknown>("/api/v1/auth/2fa/disable", { code }),
    onSuccess: () => qc.invalidateQueries({ queryKey: TOTP_KEY }),
  });
}

export function useStartSetup() {
  return useMutation({
    mutationFn: async () => z.object({ secret: z.string(), provisioning_uri: z.string() }).parse(await api.post<unknown>("/api/v1/auth/2fa/setup")),
  });
}

export function useEnableTotp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => codesSchema.parse(await api.post<unknown>("/api/v1/auth/2fa/enable", { code })).recovery_codes,
    onSuccess: () => qc.invalidateQueries({ queryKey: TOTP_KEY }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { old_password: string; new_password: string }) => api.post<unknown>("/api/v1/auth/change-password", input),
  });
}

/**
 * Sign out one session. The pending id travels with the call, so each row
 * shows its own state (audit defect: one spinner for every row).
 */
export function useSignOutSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.del<unknown>(`/api/v1/auth/sessions/${encodeURIComponent(id)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: OVERVIEW_KEY }),
  });
}

export function useSignOutEverywhere() {
  return useMutation({ mutationFn: () => api.del<unknown>("/api/v1/auth/sessions") });
}

/** "now" · "4 minutes ago" · "2 hours ago" · "yesterday" · "3 days ago" · "4 Dec" (SEC1's words). */
export function seenWhen(value: string | null | undefined, now: Date = new Date()): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const min = Math.round((now.getTime() - d.getTime()) / 60_000);
  if (min < 2) return "now";
  if (min < 60) return `${min} minutes ago`;
  const h = Math.round(min / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const days = Math.round(h / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d);
}

/** One session's meta line: "Kochi · now · this device" (place left out when unknown, the address in its stead). */
export function sessionMeta(s: SecuritySession, now?: Date): string {
  const parts = [s.place || s.ip_address || "", seenWhen(s.last_seen_at ?? s.created_at, now), s.current ? "this device" : ""];
  return parts.filter(Boolean).join(" · ");
}

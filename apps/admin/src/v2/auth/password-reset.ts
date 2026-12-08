"use client";

/**
 * Admin forgot-password (backend batch 2, waits on deploy):
 *   POST /admin/password/forgot {email} → always 202 {sent, minutes: 30}:
 *     the reply never says whether the address is an admin's.
 *   GET  /admin/password/reset/check?token → {valid, expires_at} | 410 LINK_INVALID
 *   POST /admin/password/reset {token, password} (12+, WEAK_PASSWORD) ends
 *     every session and trusted computer. Two-factor is still asked at sign-in.
 * The emailed link is {PUBLIC_ADMIN_URL}/reset-password?token=.
 */

import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@moa/app-kit";

const forgotSchema = z.object({ sent: z.boolean().catch(true), minutes: z.number().catch(30) }).passthrough();
const checkSchema = z.object({ valid: z.boolean(), expires_at: z.string().nullish() });

export async function sendResetLink(email: string) {
  return forgotSchema.parse((await api.post<unknown>("/api/v1/admin/password/forgot", { email: email.trim() })) ?? {});
}

export async function checkResetLink(token: string) {
  return checkSchema.parse(await api.get<unknown>("/api/v1/admin/password/reset/check", { query: { token } }));
}

export async function resetPassword(token: string, password: string) {
  await api.post<unknown>("/api/v1/admin/password/reset", { token, password });
}

export function useSendResetLink() {
  return useMutation({ mutationFn: sendResetLink });
}

export function useResetLink(token: string) {
  return useQuery({ queryKey: ["admin-v2", "reset-link", token], queryFn: () => checkResetLink(token), enabled: token.length > 0, retry: false, staleTime: Infinity });
}

export function useResetPassword() {
  return useMutation({ mutationFn: ({ token, password }: { token: string; password: string }) => resetPassword(token, password) });
}

/** A plausible email before the round trip (the server decides the rest). */
export function emailLooksOk(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

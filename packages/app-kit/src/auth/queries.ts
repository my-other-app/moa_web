"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import type { SessionUser } from "@moa/auth";

import { fetchSession, googleLogin, login, logout, type GoogleLoginInput } from "./api";
import type { LoginInput } from "./schemas";

export function useSession(initialData?: SessionUser) {
  return useQuery({
    queryKey: qk.session,
    queryFn: fetchSession,
    initialData,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput & { totp_code?: string; trust_device?: boolean }) => login(input),
    onSuccess: async () => {
      // The cookie is now set; pull the profile so the shell can render the
      // right identity immediately rather than after a navigation.
      await queryClient.invalidateQueries({ queryKey: qk.session });
    },
  });
}

/** Sign in with Google's credential; `null` from the API means it has no such route yet. */
export function useGoogleLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: GoogleLoginInput) => googleLogin(input),
    onSuccess: async (tokens) => {
      if (tokens) await queryClient.invalidateQueries({ queryKey: qk.session });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      // Clear everything, not just the session: cached lists belong to the
      // user who just signed out and must not be visible to the next one.
      queryClient.clear();
    },
  });
}

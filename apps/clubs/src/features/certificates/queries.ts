"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { nullIfRouteMissing, qk } from "@moa/api";
import { toast } from "@moa/ui";

import { useRefreshDeliveries } from "@/features/deliveries";

import { toastError } from "@/features/plan/errors";

import {
  applyDesignToIssued,
  fetchCertificateSettings,
  fetchCertificateSummary,
  saveCertificateSettings,
  fetchCertificates,
  fetchIssuePreview,
  fetchSamplePreview,
  issueCertificates,
  setCertificateRevoked,
  type CertificateQuery,
  type IssueBody,
} from "./api";

const root = (eventId: number) => [...qk.events.detail(eventId), "certificates"] as const;

export function useCertificateSummary(eventId: number) {
  return useQuery({
    queryKey: [...root(eventId), "summary"],
    queryFn: () => fetchCertificateSummary(eventId),
    staleTime: 10_000,
  });
}

export function useIssuePreview(eventId: number, body: IssueBody) {
  return useQuery({
    queryKey: [...root(eventId), "issue-preview", body],
    queryFn: () => fetchIssuePreview(eventId, body),
    enabled: body.audience !== "roles" || body.roles.length > 0,
    staleTime: 10_000,
  });
}

/** F9.3: the design drawn for a sample guest (null on a server without batch 12). */
export function useSamplePreview(eventId: number, enabled = true) {
  return useQuery({
    queryKey: [...root(eventId), "sample-preview"],
    queryFn: () => nullIfRouteMissing(() => fetchSamplePreview(eventId)),
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useCertificates(q: CertificateQuery) {
  return useQuery({
    queryKey: [...root(q.eventId), "list", q],
    queryFn: () => fetchCertificates(q),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

export function useIssueCertificates(eventId: number) {
  const refresh = useRefreshDeliveries(eventId);
  return useMutation({
    mutationFn: (body: IssueBody) => issueCertificates(eventId, body),
    onSuccess: (r) => {
      toast.success(
        r.issued ? `${r.issued} ${r.issued === 1 ? "certificate" : "certificates"} issued` : r.refreshed ? `${r.refreshed} brought onto the current design` : "Nothing new to issue",
        { description: r.issued ? "Send them when you are ready; each carries its own number." : `${r.already_issued} already had one.` }
      );
      refresh();
    },
    onError: toastError,
  });
}

export function useRevokeCertificate(eventId: number) {
  const refresh = useRefreshDeliveries(eventId);
  return useMutation({
    mutationFn: ({ registrationId, revoke }: { registrationId: string; revoke: boolean }) =>
      setCertificateRevoked(eventId, registrationId, revoke),
    onSuccess: (state) => {
      toast.success(state.revoked_at ? `${state.number} revoked` : `${state.number} reinstated`, {
        description: state.revoked_at ? "Its QR now says so, and the download is refused." : "It verifies and downloads again.",
      });
      refresh();
    },
    onError: toastError,
  });
}

/** Put the certificates already issued onto the current design (the club's explicit, confirmed choice). */
export function useApplyDesignToIssued(eventId: number) {
  const refresh = useRefreshDeliveries(eventId);
  return useMutation({
    mutationFn: () => applyDesignToIssued(eventId),
    onSuccess: (r) => {
      toast.success(r.updated === 1 ? "1 certificate is on the current design" : `${r.updated} certificates are on the current design`, {
        description: "Their numbers and verify links stay the same.",
      });
      refresh();
    },
    onError: toastError,
  });
}

/** The certificate-after-feedback switch; null on a server before batch 9. */
export function useCertificateSettings(eventId: number) {
  return useQuery({
    queryKey: [...root(eventId), "settings"],
    queryFn: () => nullIfRouteMissing(() => fetchCertificateSettings(eventId)),
    staleTime: 30_000,
    retry: false,
  });
}

export function useSaveCertificateSettings(eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => saveCertificateSettings(eventId, on),
    onSuccess: (data) => {
      qc.setQueryData([...root(eventId), "settings"], data);
      void qc.invalidateQueries({ queryKey: [...root(eventId), "summary"] });
    },
    onError: (e) => toastError(e),
  });
}

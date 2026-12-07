"use client";

/**
 * Messages › Automatic emails › Edit an email (Figma F10.2): the product's
 * email editor — blocks, a live preview for a sample or real guest, the
 * inspector with Block / Theme / Subject, send a test, save — inside the
 * event's shell, with "back" returning to the redesign's Automatic emails.
 * A review email (Thanks for registering, Not confirmed…) opens the review
 * editor, which offers to send a saved new version to those who got the old.
 *
 * The editor's own panels keep the product's look for now: PARITY G177.
 */

import { Suspense } from "react";

import { EmailEditor, EventReviewEditor } from "@/features/emails";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcSkeletonPage } from "../ui/states";
import { useDcEvent } from "../event/event-frame";

export function DcEventEmailEdit({ eventId, templateId, stage }: { eventId: number; templateId?: string; stage?: string }) {
  const { detail } = useDcEvent(eventId);
  const back = `${V2}/events/${eventId}/messages/automatic`;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: detail.data?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Automatic emails", href: back }, { label: "Edit an email" }],
    eventId,
  });
  return (
    <Suspense fallback={<DcSkeletonPage />}>
      {stage ? <EventReviewEditor eventId={eventId} stage={stage} backHref={back} /> : <EmailEditor scope={{ kind: "event", eventId }} templateId={templateId ?? ""} backHref={back} />}
    </Suspense>
  );
}

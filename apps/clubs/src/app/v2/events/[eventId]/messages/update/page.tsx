import type { Metadata } from "next";

import { DcEventSendUpdate } from "@/dc/pages/event-send-update";

export const metadata: Metadata = { title: "Send an update" };

const AUDIENCES = ["registered", "checked_in", "not_checked_in"] as const;

/** Opened from Messages on the day (F4.3) with what was written there: ?audience=&message=. */
export default async function Page({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ audience?: string; message?: string }> }) {
  const { eventId } = await params;
  const q = await searchParams;
  const audience = AUDIENCES.find((a) => a === q.audience);
  return <DcEventSendUpdate eventId={Number(eventId)} draft={{ audience, message: typeof q.message === "string" ? q.message.slice(0, 400) : undefined }} />;
}

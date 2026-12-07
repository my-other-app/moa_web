import type { Metadata } from "next";

import { DcEventEmailEdit } from "@/dc/pages/event-email-edit";

export const metadata: Metadata = { title: "Edit review email" };

export default async function Page({ params }: { params: Promise<{ eventId: string; stage: string }> }) {
  const { eventId, stage } = await params;
  return <DcEventEmailEdit eventId={Number(eventId)} stage={stage} />;
}

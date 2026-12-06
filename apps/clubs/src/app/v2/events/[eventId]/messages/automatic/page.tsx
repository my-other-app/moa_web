import type { Metadata } from "next";

import { DcEventAutomaticEmails } from "@/dc/pages/event-automatic-emails";

export const metadata: Metadata = { title: "Automatic emails" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventAutomaticEmails eventId={Number(eventId)} />;
}

import type { Metadata } from "next";

import { DcEventEmailEdit } from "@/dc/pages/event-email-edit";

export const metadata: Metadata = { title: "Edit email" };

export default async function Page({ params }: { params: Promise<{ eventId: string; templateId: string }> }) {
  const { eventId, templateId } = await params;
  return <DcEventEmailEdit eventId={Number(eventId)} templateId={decodeURIComponent(templateId)} />;
}

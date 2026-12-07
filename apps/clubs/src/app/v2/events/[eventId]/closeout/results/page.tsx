import type { Metadata } from "next";

import { DcEventResults } from "@/dc/pages/event-results";

export const metadata: Metadata = { title: "Results" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventResults eventId={Number(eventId)} />;
}

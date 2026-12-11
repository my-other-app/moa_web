import type { Metadata } from "next";

import { DcEventCloseout } from "@/dc/pages/event-closeout";

export const metadata: Metadata = { title: "Checklist & report" };

export default async function Page({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ view?: string }> }) {
  const { eventId } = await params;
  const { view } = await searchParams;
  // F1.4's "Open report" lands on the report itself.
  return <DcEventCloseout eventId={Number(eventId)} view={view === "report" ? "report" : undefined} />;
}

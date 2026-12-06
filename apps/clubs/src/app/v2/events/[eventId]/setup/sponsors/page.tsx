import type { Metadata } from "next";

import { DcEventSetupSponsors } from "@/dc/pages/event-setup-sponsors";

export const metadata: Metadata = { title: "Sponsors" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupSponsors eventId={Number(eventId)} />;
}

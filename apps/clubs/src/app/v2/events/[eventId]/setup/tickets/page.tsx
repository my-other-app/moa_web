import type { Metadata } from "next";

import { DcEventSetupTickets } from "@/dc/pages/event-setup-tickets";

export const metadata: Metadata = { title: "Tickets & pricing" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupTickets eventId={Number(eventId)} />;
}

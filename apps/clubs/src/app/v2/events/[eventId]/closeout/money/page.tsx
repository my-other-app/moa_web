import type { Metadata } from "next";

import { DcEventMoney } from "@/dc/pages/event-money";

export const metadata: Metadata = { title: "Money" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventMoney eventId={Number(eventId)} />;
}

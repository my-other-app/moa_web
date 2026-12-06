import type { Metadata } from "next";

import { DcEventSwag } from "@/dc/pages/event-swag";

export const metadata: Metadata = { title: "Swag & merch" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSwag eventId={Number(eventId)} />;
}

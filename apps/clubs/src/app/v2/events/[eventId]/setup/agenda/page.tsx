import type { Metadata } from "next";

import { DcEventSetupAgenda } from "@/dc/pages/event-setup-agenda";

export const metadata: Metadata = { title: "Agenda" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupAgenda eventId={Number(eventId)} />;
}

import type { Metadata } from "next";

import { DcEventSetupTeam } from "@/dc/pages/event-setup-team";

export const metadata: Metadata = { title: "Team & roles" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupTeam eventId={Number(eventId)} />;
}

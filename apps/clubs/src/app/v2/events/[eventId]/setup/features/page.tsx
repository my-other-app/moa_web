import type { Metadata } from "next";

import { DcEventSetupFeatures } from "@/dc/pages/event-setup-features";

export const metadata: Metadata = { title: "Features" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupFeatures eventId={Number(eventId)} />;
}

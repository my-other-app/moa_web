import type { Metadata } from "next";

import { DcEventSetupForm } from "@/dc/pages/event-setup-form";

export const metadata: Metadata = { title: "Sign-up form" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupForm eventId={Number(eventId)} />;
}

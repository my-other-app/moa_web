import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Event } from "@/v2/pages/event";

export const metadata: Metadata = { title: "Event" };

export default async function V2Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const id = Number(eventId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Event eventId={id} />
    </Suspense>
  );
}

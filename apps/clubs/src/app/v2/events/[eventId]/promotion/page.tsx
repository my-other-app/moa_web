import type { Metadata } from "next";

import { DcEventPromotionPosts } from "@/dc/pages/event-promotion-posts";

export const metadata: Metadata = { title: "Posts & share kit" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventPromotionPosts eventId={Number(eventId)} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Speaker } from "@/v2/pages/speaker";

export const metadata: Metadata = { title: "Speaker" };

export default async function V2Page({ params }: { params: Promise<{ speakerId: string }> }) {
  const { speakerId } = await params;
  const id = Number(speakerId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Speaker speakerId={id} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BadgePage } from "@/v2/pages/badge";

export const metadata: Metadata = { title: "Badge" };

export default async function V2Page({ params }: { params: Promise<{ badgeId: string }> }) {
  const { badgeId } = await params;
  const id = Number(badgeId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <BadgePage badgeId={id} />
    </Suspense>
  );
}

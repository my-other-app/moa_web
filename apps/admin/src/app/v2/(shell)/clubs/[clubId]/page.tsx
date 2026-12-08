import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Club } from "@/v2/pages/club";

export const metadata: Metadata = { title: "Club" };

export default async function V2Page({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId } = await params;
  const id = Number(clubId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Club clubId={id} />
    </Suspense>
  );
}

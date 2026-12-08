import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PayoutStatement } from "@/v2/pages/payout-statement";

export const metadata: Metadata = { title: "Payout statement" };

export default async function V2Page({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId } = await params;
  const id = Number(clubId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <PayoutStatement clubId={id} />
    </Suspense>
  );
}

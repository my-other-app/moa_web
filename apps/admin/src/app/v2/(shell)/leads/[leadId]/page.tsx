import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Lead } from "@/v2/pages/lead";

export const metadata: Metadata = { title: "Lead" };

export default async function V2Page({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const id = Number(leadId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Lead leadId={id} />
    </Suspense>
  );
}

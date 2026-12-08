import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SupportCases } from "@/v2/pages/support";

export const metadata: Metadata = { title: "Support case" };

export default async function V2Page({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const id = Number(caseId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <SupportCases caseId={id} />
    </Suspense>
  );
}

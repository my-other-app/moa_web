import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Organisation } from "@/v2/pages/organisation";

export const metadata: Metadata = { title: "Organisation" };

export default async function V2Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  const id = Number(orgId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Organisation orgId={id} />
    </Suspense>
  );
}

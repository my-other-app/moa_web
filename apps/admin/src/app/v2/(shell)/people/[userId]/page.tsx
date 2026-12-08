import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Person } from "@/v2/pages/person";

export const metadata: Metadata = { title: "Person" };

export default async function V2Page({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const id = Number(userId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <Suspense>
      <Person userId={id} />
    </Suspense>
  );
}

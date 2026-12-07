import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminPreview, PREVIEW_SCREENS } from "@/v2/preview/admin-preview";

/**
 * Dev-only: a v2 admin screen with sample data, for side-by-side comparison
 * with its Figma frame. Never built into production.
 */
export default async function DcPreviewPage({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { screen } = await params;
  if (!(PREVIEW_SCREENS as readonly string[]).includes(screen)) notFound();
  return (
    <Suspense>
      <AdminPreview screen={screen} />
    </Suspense>
  );
}

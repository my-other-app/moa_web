import { notFound } from "next/navigation";

import { DcPreview } from "@/dc/preview/dc-preview";

/**
 * Dev-only: a redesigned screen in the real shell with sample data, for
 * side-by-side comparison with its Figma frame. Never built into production.
 */
export default async function DcPreviewPage({ params }: { params: Promise<{ screen: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { screen } = await params;
  return <DcPreview screen={screen} />;
}

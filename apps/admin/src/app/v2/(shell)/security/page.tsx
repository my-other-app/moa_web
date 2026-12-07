import type { Metadata } from "next";

import { MySecurity } from "@/v2/pages/my-security";

export const metadata: Metadata = { title: "My security" };

export default function V2SecurityPage() {
  return <MySecurity />;
}

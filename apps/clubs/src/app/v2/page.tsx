import type { Metadata } from "next";

import { DcHome } from "@/dc/pages/home";

export const metadata: Metadata = { title: "Home" };

export default function V2HomePage() {
  return <DcHome />;
}

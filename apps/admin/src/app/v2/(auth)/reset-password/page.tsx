import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPassword } from "@/v2/auth/reset-password";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false, follow: false } };

/** The emailed link ({PUBLIC_ADMIN_URL}/reset-password?token=); no session (proxy.ts leaves it open). */
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}

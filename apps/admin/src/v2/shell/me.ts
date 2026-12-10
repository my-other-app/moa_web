"use client";

import * as React from "react";

/** Who is signed in, for lines such as a form dialog's "Logged as Nikhil Varma" (AdminShell provides it). */
export const AdminMeContext = React.createContext<{ id: number; name: string } | null>(null);

export function useAdminMe() {
  return React.useContext(AdminMeContext);
}

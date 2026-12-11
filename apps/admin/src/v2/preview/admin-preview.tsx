"use client";

/**
 * Dev-only: v2 admin screens with sample data, for side-by-side checks with
 * their Figma frames (e2e/dc-preview.spec.ts). Nothing here calls the API
 * for data it shows: every query it reads is seeded before the first render.
 */

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import { DcPanel } from "@moa/dc";
import { DcPreviewPath } from "@moa/dc/shell";

import { OPS_ME_KEY } from "@/features/ops/queries";
import { AcceptInviteV2 } from "../auth/accept-invite";
import { CodeStep } from "../auth/code-step";
import { GetBackIn } from "../auth/get-back-in";
import { SetupTwoFactor } from "../auth/setup-two-factor";
import { SignIn } from "../auth/sign-in";
import type { useSignIn } from "../auth/use-sign-in";
import { V2_PAGES } from "../nav";
import { MySecurity } from "../pages/my-security";
import { OVERVIEW_KEY, TOTP_KEY } from "../security/queries";
import { AdminShell } from "../shell/admin-shell";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, RoleReason } from "../ui/role-limit";
import { SectionRow } from "../ui/section";
import * as fx from "./fixtures";
import { PAGE_ELEMENTS } from "./pages";
import { PAGE_SCREENS, type PageScreen } from "./screens";


function stubFlow(mode: "app" | "backup"): ReturnType<typeof useSignIn> {
  const none = async () => undefined;
  return { step: "code", mode, setMode: () => undefined, second: { via: "password" }, who: "nikhil.v@example.com", problem: null, busy: false, withPassword: none, withGoogle: none, back: () => undefined };
}

function useSeed(screen: string) {
  const qc = useQueryClient();
  React.useState(() => {
    qc.setDefaultOptions({ queries: { staleTime: Infinity, retry: false, retryOnMount: false, refetchInterval: false, refetchOnWindowFocus: false } });
    const role = screen === "x1" || screen === "person-support" ? "support" : "owner";
    // SEC1 draws Figma's address in its subtitle; X1's person page is seen by Neha S. (Support).
    qc.setQueryData(qk.session, screen === "person-support" ? fx.supportUser : { ...fx.previewUser, admin_role: role, ...(screen === "sec1" ? { email: "nikhil.v@example.com" } : {}) });
    qc.setQueryData(OPS_ME_KEY, fx.opsMe(role));
    // S1 reads its pixel fixture (e2e/fixtures/S1-admins.json) through the gateway.
    if (screen !== "admins") qc.setQueryData(["admin", "admins"], fx.admins);
    // S7 draws "2 sessions" from its pixel fixture (e2e/fixtures/S7-backups.json).
    if (screen !== "backups" && screen !== "sec1") qc.setQueryData(OVERVIEW_KEY, fx.sessions);
    qc.setQueryData(["v2", "invite", "preview"], fx.invite);
    if (screen === "sec1-error") {
      qc.getQueryCache()
        .build(qc, { queryKey: TOTP_KEY })
        .setState({ status: "error", fetchStatus: "idle", error: new Error("502 Bad Gateway"), errorUpdatedAt: Date.now() });
    } else if (screen !== "sec1") {
      // SEC1 reads its pixel fixture (e2e/fixtures/SEC1-my-security.json).
      qc.setQueryData(TOTP_KEY, fx.totp);
    }
    return true;
  });
}

function RoleDemo() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <AdminPageHeader title="Refund a payment" subtitle="X1: how a limited role sees an action it can't take." />
      <DcPanel className="max-w-xl">
        <SectionRow title="Refund ₹499 to Meera N." meta="Razorpay · pay_Pxyz">
          <LimitedButton cap="manage_money" danger>
            Refund
          </LimitedButton>
        </SectionRow>
        <RoleReason role="support" />
      </DcPanel>
    </div>
  );
}

function Screen({ screen }: { screen: string }) {
  if (screen in PAGE_SCREENS) return <AdminShell user={screen === "person-support" ? fx.supportUser : fx.previewUser}>{PAGE_ELEMENTS[screen as PageScreen]()}</AdminShell>;
  switch (screen) {
    case "a0-1":
      return <SignIn googleStandIn />;
    case "a0-2":
      return <CodeStep flow={stubFlow("app")} email={fx.previewUser.email} password="" />;
    case "a0-2-backup":
      return <CodeStep flow={stubFlow("backup")} email={fx.previewUser.email} password="" />;
    case "a0-3":
      return <SetupTwoFactor preview={fx.setup} />;
    case "a0-4":
      return <AcceptInviteV2 token="preview" />;
    case "a0-5":
      return <GetBackIn />;
    case "x1":
      return (
        <AdminShell user={{ ...fx.previewUser, admin_role: "support" }}>
          <RoleDemo />
        </AdminShell>
      );
    case "shell":
      return (
        <AdminShell user={fx.previewUser}>
          <div className="p-6">
            <AdminPageHeader title="Home" subtitle="The shell alone: sidebar, top bar, bell, search." />
          </div>
        </AdminShell>
      );
    default:
      return (
        <AdminShell user={fx.previewUser}>
          <MySecurity />
        </AdminShell>
      );
  }
}

export function AdminPreview({ screen }: { screen: string }) {
  useSeed(screen);
  const path = screen in PAGE_SCREENS ? PAGE_SCREENS[screen as PageScreen] : screen.startsWith("sec1") ? V2_PAGES.security : "/v2";
  return (
    <DcPreviewPath.Provider value={path}>
      <Screen screen={screen} />
    </DcPreviewPath.Provider>
  );
}

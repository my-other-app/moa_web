"use client";

/**
 * O1 Push to everyone (707:9538) on backend batch 3 (G17): GET /admin/push
 * (limit per day, sent today, left today, phones reachable, last 10 sends)
 * and POST /admin/push/broadcast. Title (50), message (150), opens (an app
 * path or https), send to everyone or up to 4 topics; a live preview; "Send
 * a test to my phone" (test: only my own devices, not counted); "Review and
 * send…" asks the server first (dry_run: how many devices or people, pushes
 * left today) and then confirms; the send can't be taken back. Owner and
 * Content (`broadcast`).
 *
 * A real send needs the typed word SEND (owner, 9 Dec; batch 4 B sends
 * `confirm: "SEND"`). Recent pushes show opened % and turned off (batch 4 B).
 *
 * Figma's page (11 Dec): New push (Title / Message with "Up to N characters ·
 * N used", Opens as a list of app places or another link, Send to everyone
 * or people who follow some topics), Before you send (pushes left today,
 * can't be taken back), Preview, Push health (phones reachable, opened last
 * push, turned off this month). The KPI row and the recent-pushes list are
 * gone (Figma draws neither; every send is in the Activity log).
 *
 * Waits on deploy: all of it (batch 3 + 4). On an older server this page
 * shows today's push screen inside the new frame; opened % shows "—".
 * Proposed (batch 23, optional): `checked_at`, `turned_off_month`.
 */

import * as React from "react";
import { DcChip, DcPanel, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { useTopicTree } from "@/features/interests";
import { PushPage } from "@/features/push";
import { PUSH_BODY_MAX, PUSH_CONFIRM_WORD, lastOpened, PUSH_TITLE_MAX, pushReady, usePushBroadcast, usePushSummary, validPushLink, type PushInput } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { Facts, LegacyTab, PanelHead, RecordRow, TwoColumns } from "../ui/detail";
import { AdminTextField, adminInput } from "../ui/field";
import { num, shortDayLabel } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";

const MAX_TOPICS = 4;

/** Picks or drops a topic, never more than four (exported for tests). */
export function toggleTopic(ids: readonly number[], id: number): number[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  return ids.length >= MAX_TOPICS ? [...ids] : [...ids, id];
}

/** "1,234 phones" or "560 people" from a dry run's reach (exported for tests). */
export function reachLabel(reach: unknown): string | null {
  if (!reach || typeof reach !== "object") return null;
  const r = reach as { devices?: number | null; people?: number | null };
  if (typeof r.devices === "number") return `${r.devices.toLocaleString("en-IN")} phone${r.devices === 1 ? "" : "s"}`;
  if (typeof r.people === "number") return `${r.people.toLocaleString("en-IN")} ${r.people === 1 ? "person" : "people"}`;
  return null;
}

/** Where a tap takes them: the app's own places (paths the app opens), or another link. */
export const OPENS = [
  { value: "/", label: "Home" },
  { value: "/whats-new", label: "What’s new page" },
  { value: "/explore", label: "Explore" },
  { value: "/events", label: "Events" },
  { value: "other", label: "Another link…" },
] as const;

/** "Checked 2 min ago" / "Checked just now" / "Checked 3 Dec" (exported for tests). */
export function checkedLabel(iso: string | null | undefined, now: Date): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const min = Math.floor((now.getTime() - t) / 60_000);
  if (min < 1) return "Checked just now";
  if (min < 60) return `Checked ${min} min ago`;
  if (min < 24 * 60) return `Checked ${Math.floor(min / 60)} h ago`;
  return `Checked ${shortDayLabel(iso, now)}`;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="dc-small-medium text-dc-ink">
        {label}
      </label>
      {children}
      {hint ? <p className="dc-caption text-dc-muted">{hint}</p> : null}
    </div>
  );
}

function Composer({ s }: { s: NonNullable<ReturnType<typeof usePushSummary>["data"]> }) {
  const tree = useTopicTree();
  const send = usePushBroadcast();
  const now = new Date();
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [opens, setOpens] = React.useState<string>("/");
  const [link, setLink] = React.useState("");
  const [to, setTo] = React.useState<"all" | "topics">("all");
  const [topics, setTopics] = React.useState<number[]>([]);
  const [review, setReview] = React.useState<{ reach: string | null; left: number | null } | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  const leftToday = s.left_today ?? 0;
  const chosen = to === "topics" ? topics : [];
  const target = opens === "other" ? link.trim() : opens;
  const input: PushInput = { title: title.trim(), body: body.trim(), link: target && target !== "/" ? target : undefined, topic_ids: chosen };
  const ready = pushReady(input) && (to === "all" || chosen.length > 0);
  const opened = lastOpened(s.recent);
  const last = s.recent[0]?.created_at ?? s.recent[0]?.sent_at ?? null;
  const devices = s.reach?.devices;

  async function startReview() {
    setChecking(true);
    setNote(null);
    try {
      const r = await send.mutateAsync({ ...input, dry_run: true });
      setReview({ reach: reachLabel(r.reach), left: typeof r.left_today === "number" ? r.left_today : null });
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The server didn’t answer.");
    } finally {
      setChecking(false);
    }
  }

  async function sendTest() {
    setNote(null);
    try {
      const r = await send.mutateAsync({ ...input, test: true });
      setNote(r.sent ? "Sent to your phone." : "You have no phone signed in to the app.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "The test didn’t go.");
    }
  }

  return (
    <TwoColumns
      sideWidth={400}
      main={
        <>
          <DcPanel>
            <PanelHead eyebrow="New push" />
            <div className="flex flex-col gap-3 px-5 py-4">
              <AdminTextField label="Title" value={title} onChange={setTitle} maxLength={PUSH_TITLE_MAX} hint={`Up to ${PUSH_TITLE_MAX} characters · ${title.length} used`} />
              <AdminTextField label="Message" value={body} onChange={setBody} maxLength={PUSH_BODY_MAX} hint={`Up to ${PUSH_BODY_MAX} characters · ${body.length} used`} />
              <Field id="push-opens" label="Opens" hint="Where a tap takes them">
                <select id="push-opens" value={opens} onChange={(e) => setOpens(e.target.value)} className={cn(adminInput, "cursor-pointer appearance-none")}>
                  {OPENS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              {opens === "other" ? (
                <AdminTextField label="Link" value={link} onChange={setLink} placeholder="/events/devfest-2026 or https://…" error={validPushLink(link) ? null : "An app path starting with / or an https:// address"} />
              ) : null}
              <Field id="push-to" label="Send to">
                <select id="push-to" value={to} onChange={(e) => setTo(e.target.value === "topics" ? "topics" : "all")} className={cn(adminInput, "cursor-pointer appearance-none")}>
                  <option value="all">{`Everyone with notifications on${devices != null ? ` · ${num(devices)} phones` : ""}`}</option>
                  <option value="topics">People who follow some topics…</option>
                </select>
              </Field>
              {to === "topics" ? (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    {(tree.data ?? []).map((t) => (
                      <DcChip key={t.id} on={topics.includes(t.id)} label={t.name} onClick={() => setTopics((ids) => toggleTopic(ids, t.id))} />
                    ))}
                  </div>
                  <p className="dc-caption text-dc-muted">Up to {MAX_TOPICS} topics: people who follow any of them.</p>
                </div>
              ) : null}
              {note ? <p className="dc-small text-dc-text">{note}</p> : null}
              <div className="flex flex-wrap items-center gap-2">
                <LimitedButton cap="broadcast" tone="ghost" disabled={!ready || send.isPending} onClick={() => void sendTest()}>
                  Send a test to my phone
                </LimitedButton>
                <span className="flex-1" />
                <LimitedButton cap="broadcast" tone="accent" disabled={!ready || leftToday <= 0 || checking} onClick={() => void startReview()}>
                  {checking ? "Checking…" : "Review and send"}
                </LimitedButton>
              </div>
            </div>
          </DcPanel>
          <DcPanel>
            <PanelHead eyebrow="Before you send" />
            <RecordRow title="Pushes left today" line={[`${num(s.limit_per_day)} a day`, last ? `last one ${shortDayLabel(last, now)}` : null].filter(Boolean).join(" · ")}>
              <DcTag tone={leftToday > 0 ? "good" : "bad"}>{`${num(leftToday)} of ${num(s.limit_per_day)}`}</DcTag>
            </RecordRow>
            <RecordRow title="Can’t be taken back" line="Once sent, it reaches phones in about a minute">
              <DcTag tone="warn">Final</DcTag>
            </RecordRow>
          </DcPanel>
        </>
      }
      side={
        <>
          <DcPanel>
            <PanelHead eyebrow="Preview" />
            <div className="p-5">
              <div className="flex flex-col gap-1 rounded-dc-xl bg-dc-sunken px-4 py-3">
                <p className="dc-caption text-dc-muted">MyOtherApp · now</p>
                <p className="dc-body-medium break-words text-dc-ink">{title.trim() || "Your title"}</p>
                <p className="dc-small max-w-[310px] break-words text-dc-text">{body.trim() || "Your message"}</p>
              </div>
            </div>
          </DcPanel>
          <Facts
            eyebrow="Push health"
            meta={checkedLabel(s.checked_at, now) ?? undefined}
            rows={[
              ["Phones reachable", devices != null ? num(devices) : "—"],
              ["Opened last push", opened ? `${opened.pct}%` : "—"],
              ["Turned off this month", s.turned_off_month != null ? num(s.turned_off_month) : "—"],
            ]}
          />
          <AdminConfirm
            open={review != null}
            onOpenChange={(v) => (v ? undefined : setReview(null))}
            spec={{
              title: `Send “${input.title}” to ${review?.reach ?? (chosen.length ? "these topics" : "everyone")}?`,
              body: `${input.body}${review?.left != null ? `\n\n${num(review.left)} pushes left today, this one included.` : ""} A push can’t be taken back.`,
              confirmLabel: "Send now",
              danger: true,
              typed: { label: `Type ${PUSH_CONFIRM_WORD} to send`, value: PUSH_CONFIRM_WORD },
            }}
            onConfirm={async () => {
              await send.mutateAsync(input);
              setTitle("");
              setBody("");
              setOpens("/");
              setLink("");
              setTo("all");
              setTopics([]);
              setNote("Sent.");
            }}
          />
        </>
      }
    />
  );
}

export function Push() {
  const summary = usePushSummary();
  useAdminCrumbs([{ label: "Outreach" }, { label: "Push to everyone" }]);
  const s = summary.data;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Push to everyone" subtitle="A notification to every phone with the app · owners only · use for platform news, not club events" />
      {summary.isError ? (
        <DcPanel>
          <SectionError what="Push figures" error={summary.error} onRetry={() => void summary.refetch()} retrying={summary.isFetching} />
        </DcPanel>
      ) : summary.isPending ? (
        <SectionLoading rows={4} />
      ) : s === null ? (
        <LegacyTab note="The new push composer arrives with the next server update (backend batch 3). Until then, today’s screen:">
          <PushPage />
        </LegacyTab>
      ) : s ? (
        <Composer s={s} />
      ) : null}
    </div>
  );
}

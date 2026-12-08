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
 * Waits on deploy: all of it (batch 3 + 4). On an older server this page
 * shows today's push screen inside the new frame; opened % shows "—".
 */

import * as React from "react";
import { DcChip, DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { useTopicTree } from "@/features/interests";
import { PushPage } from "@/features/push";
import { PUSH_BODY_MAX, PUSH_CONFIRM_WORD, lastOpened, PUSH_TITLE_MAX, pushReady, usePushBroadcast, usePushSummary, validPushLink, type PushInput } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { KpiRow, LegacyTab } from "../ui/detail";
import { AdminTextField, adminInput } from "../ui/field";
import { dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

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

function Preview({ title, body }: { title: string; body: string }) {
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Preview" meta="On a phone" />
      <div className="px-5 py-4">
        <div className="rounded-dc-xl border border-dc-line bg-dc-sunken p-3">
          <p className="dc-caption text-dc-muted">MyOtherApp · now</p>
          <p className="dc-small-medium mt-1 break-words text-dc-ink">{title.trim() || "Your title"}</p>
          <p className="dc-small mt-0.5 break-words text-dc-text">{body.trim() || "Your message"}</p>
        </div>
      </div>
    </DcPanel>
  );
}

function Composer({ leftToday }: { leftToday: number }) {
  const tree = useTopicTree();
  const send = usePushBroadcast();
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [link, setLink] = React.useState("");
  const [topics, setTopics] = React.useState<number[]>([]);
  const [review, setReview] = React.useState<{ reach: string | null; left: number | null } | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  const input: PushInput = { title: title.trim(), body: body.trim(), link: link.trim() || undefined, topic_ids: topics };
  const ready = pushReady(input);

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
    <div className="flex flex-col items-start gap-4 lg:flex-row">
      <DcPanel className="w-full min-w-0 flex-1">
        <DcPanelHeader eyebrow="New push" meta={`${num(leftToday)} left today`} />
        <div className="flex flex-col gap-4 px-5 py-4">
          <AdminTextField label={`Title (${title.length}/${PUSH_TITLE_MAX})`} value={title} onChange={setTitle} maxLength={PUSH_TITLE_MAX} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="push-body" className="dc-small-medium text-dc-ink">
              Message ({body.length}/{PUSH_BODY_MAX})
            </label>
            <textarea id="push-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={PUSH_BODY_MAX} rows={3} className={adminInput} />
          </div>
          <AdminTextField label="Opens (optional)" value={link} onChange={setLink} placeholder="/events/devfest-2026 or https://…" error={validPushLink(link) ? null : "An app path starting with / or an https:// address"} />
          <div className="flex flex-col gap-2">
            <p className="dc-small-medium text-dc-ink">Send to</p>
            <div className="flex flex-wrap gap-2">
              <DcChip on={topics.length === 0} label="Everyone" onClick={() => setTopics([])} />
              {(tree.data ?? []).map((t) => (
                <DcChip key={t.id} on={topics.includes(t.id)} label={t.name} onClick={() => setTopics((ids) => toggleTopic(ids, t.id))} />
              ))}
            </div>
            <p className="dc-caption text-dc-muted">Up to {MAX_TOPICS} topics: people who follow any of them. Everyone with the app otherwise.</p>
          </div>
          {note ? <p className="dc-small text-dc-text">{note}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <LimitedButton cap="broadcast" tone="ghost" disabled={!ready || send.isPending} onClick={() => void sendTest()}>
              Send a test to my phone
            </LimitedButton>
            <LimitedButton cap="broadcast" tone="accent" disabled={!ready || leftToday <= 0 || checking} onClick={() => void startReview()}>
              {checking ? "Checking…" : "Review and send…"}
            </LimitedButton>
          </div>
          {leftToday <= 0 ? <p className="dc-caption text-dc-muted">Today’s pushes are used up. More tomorrow (India time).</p> : null}
        </div>
      </DcPanel>
      <div className="w-full lg:w-[320px] lg:shrink-0">
        <Preview title={title} body={body} />
      </div>
      <AdminConfirm
        open={review != null}
        onOpenChange={(v) => (v ? undefined : setReview(null))}
        spec={{
          title: `Send “${input.title}” to ${review?.reach ?? (topics.length ? "these topics" : "everyone")}?`,
          body: `${input.body}${review?.left != null ? `\n\n${num(review.left)} pushes left today, this one included.` : ""} A push can’t be taken back.`,
          confirmLabel: "Send now",
          danger: true,
          typed: { label: `Type ${PUSH_CONFIRM_WORD} to send`, value: PUSH_CONFIRM_WORD },
        }}
        onConfirm={async () => {
          await send.mutateAsync(input);
          setTitle("");
          setBody("");
          setLink("");
          setTopics([]);
          setNote("Sent.");
        }}
      />
    </div>
  );
}

export function Push() {
  const summary = usePushSummary();
  useAdminCrumbs([{ label: "Outreach" }, { label: "Push to everyone" }]);
  const s = summary.data;
  const opened = s ? lastOpened(s.recent) : null;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Push to everyone" subtitle="A notification on every phone with the app, or on the phones of people who follow some topics" />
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
        <>
          <KpiRow>
            <DcKpiCard label="Phones reachable" value={s.reach?.devices != null ? num(s.reach.devices) : "—"} caption="signed in, pushes on" />
            <DcKpiCard label="Left today" value={num(s.left_today)} caption={`of ${num(s.limit_per_day)} a day`} />
            <DcKpiCard label="Sent today" value={num(s.sent_today)} />
            <DcKpiCard label="Opened, last push" value={opened ? `${opened.pct}%` : "—"} caption={opened ? (opened.turnedOff != null ? `${num(opened.turnedOff)} turned pushes off` : undefined) : "not on this server yet"} />
          </KpiRow>
          <Composer leftToday={s.left_today ?? 0} />
          <DcPanel>
            <DcPanelHeader eyebrow="Recent pushes" />
            {s.recent.length === 0 ? (
              <ListEmpty>No push sent from here yet.</ListEmpty>
            ) : (
              <ul>
                {s.recent.map((r, i) => (
                  <li key={r.id ?? i} className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      <p className="dc-small-medium truncate text-dc-ink">{r.title || "Untitled"}</p>
                      <p className="dc-caption truncate text-dc-muted">{r.body}</p>
                    </div>
                    {typeof r.audience === "string" && r.audience !== "all" ? <DcTag tone="neutral" dot={false}>Topics</DcTag> : null}
                    {r.opened_pct != null ? (
                      <span className="dc-caption text-dc-text">
                        {r.reach != null ? `${num(r.reach)} · ` : ""}
                        {r.opened_pct}% opened{r.turned_off ? ` · ${num(r.turned_off)} turned off` : ""}
                      </span>
                    ) : null}
                    <span className="dc-caption text-dc-muted">{dayLabel(r.created_at ?? r.sent_at ?? null)}</span>
                  </li>
                ))}
              </ul>
            )}
          </DcPanel>
        </>
      ) : null}
    </div>
  );
}

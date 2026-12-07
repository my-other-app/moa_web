"use client";

/**
 * The "more" menu on an event row: every action the current list's row menu
 * has (edit, duplicate, public page, copy link, delete), with the same
 * host-only rules for co-hosted events and the same delete warning. Only the
 * look and the routes (/v2) are new.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { BanIcon, CopyIcon, CopyPlusIcon, ExternalLinkIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import { hostOnlyReason } from "@/features/cohosts/schemas";
import { useDeleteEvent } from "@/features/event-form";
import { publicUrl, type ClubEvent } from "@/features/events";

import { DcDuplicateDialog } from "../event/flow-dialogs";
import { useLimitGate } from "@/features/plan";

import { V2 } from "../shell/nav";

const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

export type MenuEvent = Pick<ClubEvent, "id" | "name" | "slug"> &
  Partial<Pick<ClubEvent, "registration_count" | "requests_pending" | "viewer_role" | "event_datetime">> & { club?: { name: string } | null | undefined };

export function DcEventMenu({
  event,
  className,
  outline,
  onCancel,
  onDeleted,
}: {
  event: MenuEvent;
  className?: string;
  /** The event header's 36px bordered button rather than the row's plain one. */
  outline?: boolean;
  /** Offers "Cancel event…" (the event header passes it when the role and the server allow it). */
  onCancel?: () => void;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const remove = useDeleteEvent();
  const { can } = useAccess();
  const cohost = event.viewer_role === "cohost";
  const monthly = useLimitGate("events_per_month");
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [dupOpen, setDupOpen] = React.useState(false);
  const registered = event.registration_count ?? 0;
  const waiting = event.requests_pending ?? 0;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl(event));
      toast.success("Public event link copied");
    } catch {
      window.open(publicUrl(event), "_blank", "noopener,noreferrer");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`More for ${event.name}`}
            className={cn(
              "relative z-10 grid shrink-0 place-items-center rounded-dc-img transition-colors focus-visible:outline-2 focus-visible:outline-dc-link",
              outline
                ? "size-9 border border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover data-[state=open]:border-dc-line-hover"
                : "size-8 text-dc-muted hover:bg-dc-sunken hover:text-dc-ink data-[state=open]:bg-dc-sunken data-[state=open]:text-dc-ink",
              className
            )}
          >
            <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dc w-56 rounded-dc-lg border border-dc-line bg-dc-bg p-1 shadow-[0_8px_24px_rgba(17,24,39,0.08)]">
          <DropdownMenuItem className={ITEM} onClick={() => router.push(`${V2}/events/${event.id}/setup`)}>
            <PencilIcon className="size-4" strokeWidth={1.75} /> Edit details
          </DropdownMenuItem>
          {cohost ? null : (
            <DropdownMenuItem className={ITEM} onClick={monthly.guard(() => setDupOpen(true))}>
              <CopyPlusIcon className="size-4" strokeWidth={1.75} /> Duplicate
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator className="bg-dc-line" />
          <DropdownMenuItem className={ITEM} onClick={() => window.open(publicUrl(event), "_blank", "noopener,noreferrer")}>
            <ExternalLinkIcon className="size-4" strokeWidth={1.75} /> Open public page
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} onClick={copyLink}>
            <CopyIcon className="size-4" strokeWidth={1.75} /> Copy public link
          </DropdownMenuItem>
          {cohost ? (
            <>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuLabel className="dc-caption px-2.5 py-2 font-normal text-dc-muted">{hostOnlyReason("menu", event.club?.name)}</DropdownMenuLabel>
            </>
          ) : null}
          {onCancel && !cohost ? (
            <>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={onCancel}>
                <BanIcon className="size-4" strokeWidth={1.75} /> Cancel event…
              </DropdownMenuItem>
            </>
          ) : null}
          {can.delete_events && !cohost ? (
            <>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={() => setConfirmOpen(true)}>
                <Trash2Icon className="size-4" strokeWidth={1.75} /> Delete event
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {dupOpen ? <DcDuplicateDialog event={event} onClose={() => setDupOpen(false)} /> : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
          <AlertDialogHeader>
            <AlertDialogTitle className="dc-title-m text-dc-ink">Delete “{event.name}”?</AlertDialogTitle>
            <AlertDialogDescription className="dc-body text-dc-text">
              {registered > 0 ? (
                <>
                  <strong className="text-dc-ink">
                    {registered.toLocaleString("en-IN")} {registered === 1 ? "person has" : "people have"} already registered.
                  </strong>{" "}
                  They lose this event and their tickets. This cannot be undone from here.{onCancel ? " To call it off and tell them, cancel the event instead." : ""}
                </>
              ) : (
                "This removes the event from the app. It cannot be undone from here."
              )}
              {waiting > 0 ? (
                <>
                  {" "}
                  <strong className="text-dc-ink">
                    {waiting.toLocaleString("en-IN")} {waiting === 1 ? "registration is" : "registrations are"} under review.
                  </strong>{" "}
                  They close, and each person gets a polite email saying you weren&apos;t able to confirm their registration.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90"
              onClick={() => void remove.mutateAsync(event.id).then(() => onDeleted?.(), () => undefined)}
            >
              Delete event
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

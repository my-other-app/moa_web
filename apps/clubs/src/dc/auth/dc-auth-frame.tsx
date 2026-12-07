import type * as React from "react";
import { CheckIcon } from "lucide-react";
import { cn } from "@moa/ui";

/**
 * The front door in the redesign (Figma F38/F39 "Auth Brand Panel"): a dark
 * brand sheet on the left with what the product does, the form centred on
 * the canvas to the right. On a phone (F38.9) only the form shows, with the
 * mark above it. Same props as the current AuthFrame, so a page swaps one
 * import to move over; the forms inside (sign-in with its code step and
 * Google, the reset, the application, the invite) are the product's own.
 */
export const DC_AUTH_POINTS = ["Sign-ups, tickets and the door in one list", "Messages by email, WhatsApp and the app", "Certificates, results and a report when it’s over"];

function Mark({ onDark }: { onDark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="dc-body-medium grid size-9 shrink-0 place-items-center rounded-dc-img border border-dc-accent-line bg-dc-accent text-dc-on-accent">M</span>
      <span className="flex flex-col">
        <span className={cn("dc-body-medium", onDark ? "text-white" : "text-dc-ink")}>MyOtherApp</span>
        <span className={cn("dc-eyebrow", onDark ? "text-white/70" : "text-dc-muted")}>Clubs</span>
      </span>
    </span>
  );
}

export function DcAuthFrame({
  headline = "Run every event from one place",
  points = DC_AUTH_POINTS,
  foot = "Guests and students sign in at myotherapp.in",
  wide,
  children,
}: {
  headline?: string;
  points?: string[];
  foot?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="dc flex min-h-dvh gap-4 bg-dc-subtle p-2 text-dc-ink sm:p-4">
      <aside aria-label="MyOtherApp Clubs" className="hidden w-[36%] max-w-[520px] shrink-0 flex-col justify-between rounded-dc-3xl bg-dc-hero p-12 text-white lg:flex">
        <Mark onDark />
        <div>
          <p className="text-[22px] leading-7 font-semibold tracking-[-0.2px]">{headline}</p>
          <ul className="mt-5 grid gap-3">
            {points.map((p) => (
              <li key={p} className="dc-small flex items-center gap-2.5 text-white/85">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-dc-accent text-dc-on-accent" aria-hidden="true">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="dc-caption text-white/70">{foot}</p>
      </aside>
      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className={cn("w-full motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300", wide ? "max-w-[560px]" : "max-w-[440px]")}>
          <div className="mb-8 lg:hidden">
            <Mark />
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}

/** The heading every door page starts with (F38.1 "Sign in to your club"). */
export function DcAuthHeading({ title, body }: { title: string; body?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.2px] text-dc-ink">{title}</h1>
      {body ? <p className="dc-small mt-2 text-dc-text">{body}</p> : null}
    </header>
  );
}

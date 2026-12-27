"use client";

import { useState } from "react";

import { buildActivityIcs } from "@/lib/activities/ics";
import { capture } from "@/lib/analytics/posthog";
import type { Activity, ActivityDate } from "@/types/activity";

export function CalendarButton({
  activity,
  date,
  variant = "secondary",
}: {
  activity: Activity;
  date: ActivityDate;
  /** "primary" is the mobile bar's main action when there is no listing to open. */
  variant?: "secondary" | "primary";
}) {
  function download() {
    const blob = new Blob([buildActivityIcs(activity, date)], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activity.slug}.ics`;
    link.click();
    URL.revokeObjectURL(url);
    capture("calendar_added", { activity_slug: activity.slug });
  }

  return (
    <button
      type="button"
      onClick={download}
      className={
        variant === "primary"
          ? "rounded-full bg-action px-5 py-3 text-[15px] font-semibold text-white"
          : secondaryButton
      }
    >
      {variant === "primary" ? "Add to calendar" : "Add to calendar (.ics)"}
    </button>
  );
}

/** Native share sheet where available, otherwise copies the link. */
export function ShareButton({
  title,
  variant = "button",
}: {
  title: string;
  variant?: "button" | "text";
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    capture("share", { path: window.location.pathname });
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // The person closed the share sheet.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      className={
        variant === "text"
          ? "text-[13px] text-meta hover:text-foreground"
          : secondaryButton
      }
      aria-live="polite"
    >
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

const secondaryButton =
  "rounded-full border border-line p-3 text-center text-[15px] font-medium text-secondary-foreground hover:bg-secondary";

/** An organiser's listing, opened in a new tab and counted as an outbound click. */
export function OutboundLink({
  href,
  activitySlug,
  className,
  children,
}: {
  href: string;
  activitySlug: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => capture("outbound_click", { activity_slug: activitySlug })}
      className={className}
    >
      {children}
    </a>
  );
}

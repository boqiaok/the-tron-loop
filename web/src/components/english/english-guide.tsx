"use client";

import Link from "next/link";
import { useState } from "react";

import { activityHref } from "@/components/activities/activity-row";
import { OccurrenceList } from "@/components/activities/occurrence-list";
import {
  countEnglishSessions,
  ENGLISH_FILTERS,
  getNextSession,
  groupEnglishSessions,
  type EnglishFilter,
} from "@/lib/activities/english-guide";
import { formatTime, formatVenue, getCostLabel } from "@/lib/activities/format";
import { cn } from "@/lib/utils";
import type { Activity } from "@/types/activity";

/**
 * The weekly English groups: the next one to start, then every session from
 * today onwards, narrowed by a single filter.
 */
export function EnglishGuide({
  activities,
  renderedAt,
}: {
  activities: Activity[];
  /** When the server rendered the page, so both renders agree on "today". */
  renderedAt: string;
}) {
  const [filter, setFilter] = useState<EnglishFilter>("all");
  const now = new Date(renderedAt);
  const counts = countEnglishSessions(activities, now);
  const next = getNextSession(activities, now);
  const groups = groupEnglishSessions(activities, filter, now);

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {next ? (
        <Link
          href={activityHref(next.occurrence.activity.slug, next.occurrence.date.id)}
          className="group flex flex-col gap-1.5 rounded-[16px] bg-primary p-[18px] text-primary-foreground hover:text-primary-foreground hover:no-underline md:flex-row md:items-center md:justify-between md:gap-6 md:p-[22px]"
        >
          <span className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-[0.14em] text-[#9A9DA4] uppercase">
              Next session
            </span>
            <span className="text-xl font-semibold tracking-[-0.02em] md:text-[22px]">
              {next.when} {formatTime(next.occurrence.date.startsAt)} ·{" "}
              {next.occurrence.activity.title}
            </span>
            <span className="text-sm leading-[1.55] text-[#B8BBC1]">
              {[
                formatVenue(next.occurrence.activity),
                getCostLabel(next.occurrence.activity)?.label,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          <span className="shrink-0 text-[15px] font-medium group-hover:underline">
            See details →
          </span>
        </Link>
      ) : null}

      <div
        role="group"
        aria-label="Filter sessions"
        className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
      >
        {ENGLISH_FILTERS.filter(
          ({ value }) => value === "all" || counts[value] > 0,
        ).map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-[7px] text-[13px] whitespace-nowrap md:text-sm",
              filter === value
                ? "border-primary bg-primary font-semibold text-primary-foreground"
                : "border-line bg-card text-secondary-foreground hover:bg-secondary",
            )}
          >
            {label}{" "}
            <span className={filter === value ? "opacity-70" : "text-muted-foreground"}>
              {counts[value]}
            </span>
          </button>
        ))}
      </div>

      <OccurrenceList groups={groups} recurring />
    </div>
  );
}

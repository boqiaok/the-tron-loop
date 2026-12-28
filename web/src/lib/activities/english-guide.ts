import { TZDate } from "@date-fns/tz";

import { formatTime } from "./format";
import {
  groupByWeekday,
  isEveningStart,
  type Occurrence,
  type OccurrenceGroup,
} from "./occurrences";
import { ACTIVITY_TIME_ZONE } from "../dates/week-range";
import type { Activity } from "@/types/activity";

/** The English guide: weekly groups a learner can filter and scan from today. */

export type EnglishFilter = "all" | "today" | "free" | "evening";

export const ENGLISH_FILTERS: Array<{ value: EnglishFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "free", label: "Free" },
  { value: "evening", label: "Evenings" },
];

const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function todayIndex(now: Date): number {
  return (new TZDate(now, ACTIVITY_TIME_ZONE).getDay() + 6) % 7;
}

/**
 * The groups' sessions by weekday, starting from today, with today and
 * tomorrow named as such. A filter narrows the sessions, not the activities,
 * so an evening filter keeps only a group's evening session and the today
 * filter leaves out sessions that have already finished.
 */
export function groupEnglishSessions(
  activities: Activity[],
  filter: EnglishFilter,
  now: Date,
): OccurrenceGroup[] {
  const today = todayIndex(now);
  const kept = activities
    .filter((activity) => filter !== "free" || activity.costType === "free")
    .map((activity) =>
      filter === "evening"
        ? {
            ...activity,
            dates: activity.dates.filter((date) => isEveningStart(date.startsAt)),
          }
        : activity,
    );
  const daysAway = (group: OccurrenceGroup) =>
    (WEEKDAYS.indexOf(group.key) - today + 7) % 7;

  const timeNow = formatTime(now.toISOString());
  const stillToCome = ({ date }: Occurrence) =>
    formatTime(date.endsAt ?? date.startsAt) > timeNow;

  return groupByWeekday(kept)
    .filter((group) => filter !== "today" || daysAway(group) === 0)
    .map((group) =>
      filter === "today"
        ? { ...group, occurrences: group.occurrences.filter(stillToCome) }
        : group,
    )
    .filter((group) => group.occurrences.length)
    .sort((left, right) => daysAway(left) - daysAway(right))
    .map((group) => ({
      ...group,
      label:
        daysAway(group) === 0
          ? `Today · ${group.label}`
          : daysAway(group) === 1
            ? `Tomorrow · ${group.label}`
            : group.label,
    }));
}

export interface NextSession {
  /** "Today", "Tomorrow" or the weekday, e.g. "Thursday". */
  when: string;
  occurrence: Occurrence;
}

/** The first session still to start, looking from now through the week. */
export function getNextSession(
  activities: Activity[],
  now: Date,
): NextSession | undefined {
  const timeNow = formatTime(now.toISOString());
  const groups = groupEnglishSessions(activities, "all", now);
  for (const group of groups) {
    const isToday = group.label.startsWith("Today");
    const occurrence = group.occurrences.find(
      ({ date }) => !isToday || formatTime(date.startsAt) >= timeNow,
    );
    if (occurrence) {
      return { when: group.label.split(" · ")[0], occurrence };
    }
  }
  // Only today's sessions exist and all have started: the first comes round again.
  const first = groups[0]?.occurrences[0];
  return first ? { when: "Next week", occurrence: first } : undefined;
}

/** How many sessions each filter would show, so empty filters can be left out. */
export function countEnglishSessions(
  activities: Activity[],
  now: Date,
): Record<EnglishFilter, number> {
  const count = (filter: EnglishFilter) =>
    groupEnglishSessions(activities, filter, now).reduce(
      (total, group) => total + group.occurrences.length,
      0,
    );
  return {
    all: count("all"),
    today: count("today"),
    free: count("free"),
    evening: count("evening"),
  };
}

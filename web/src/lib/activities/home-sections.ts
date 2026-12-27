import { TZDate } from "@date-fns/tz";

import { formatShortDay, formatTime } from "./format";
import { getRecurringWeekdays, groupByDay, type Occurrence } from "./occurrences";
import { SHORT_WEEKDAYS } from "./weekly-sessions";
import { ACTIVITY_TIME_ZONE } from "../dates/week-range";
import type { Activity } from "@/types/activity";

/** A home page row, which names its day because the list has no day headings. */
export interface DayRow {
  day: string;
  occurrence: Occurrence;
}

/** The soonest one-off events, one row per series, in date order. */
export function listComingUp(activities: Activity[], max: number): DayRow[] {
  return groupByDay(activities)
    .flatMap((group) => group.occurrences)
    .sort((left, right) => left.date.startsAt.localeCompare(right.date.startsAt))
    .slice(0, max)
    .map((occurrence) => ({
      day: formatShortDay(occurrence.date.startsAt),
      occurrence,
    }));
}

/** Weekly activities, once each, starting with the next to run from today. */
export function listEveryWeek(
  activities: Activity[],
  max: number,
  now: Date = new Date(),
): DayRow[] {
  const today = (new TZDate(now, ACTIVITY_TIME_ZONE).getDay() + 6) % 7;
  const timeNow = formatTime(now.toISOString());
  const sessions = activities
    .flatMap((activity) =>
      activity.dates.flatMap((date) => {
        const time = formatTime(date.startsAt);
        return getRecurringWeekdays(date).map((weekday) => {
          const daysAway = (weekday - today + 7) % 7;
          return {
            occurrence: { activity, date },
            day: SHORT_WEEKDAYS[weekday],
            // A session that has started today next runs in a week.
            daysAway: daysAway === 0 && time < timeNow ? 7 : daysAway,
            time,
          };
        });
      }),
    )
    .sort(
      (left, right) =>
        left.daysAway - right.daysAway || left.time.localeCompare(right.time),
    );
  const rows = new Map<string, DayRow>();
  for (const { day, occurrence } of sessions) {
    const { id } = occurrence.activity;
    if (!rows.has(id)) rows.set(id, { day, occurrence });
  }
  return [...rows.values()].slice(0, max);
}

/** Where "Coming up" leads: the first of the two weeks that has highlights. */
export function getComingUpHref(thisWeekHighlights: number): string {
  return thisWeekHighlights > 0 ? "/whats-on" : "/whats-on?scope=next-week";
}

export interface Shortcut {
  href: string;
  label: string;
}

/**
 * The home page shortcuts. One whose list is known to be empty this week is
 * left out, so no shortcut opens an empty page.
 */
export function listShortcuts(counts: {
  family: number;
  everyWeek: number;
  exhibitions: number;
}): Shortcut[] {
  return [
    { href: "/whats-on?tier=all&when=today", label: "Today", shown: true },
    { href: "/whats-on?tier=all&when=weekend", label: "This weekend", shown: true },
    { href: "/whats-on?tier=all&cost=free", label: "Free", shown: true },
    {
      href: "/whats-on?tier=all&category=family",
      label: "Family",
      shown: counts.family > 0,
    },
    { href: "/whats-on?tier=regular", label: "Every week", shown: counts.everyWeek > 0 },
    {
      href: "/whats-on?tier=exhibitions",
      label: "Exhibitions",
      shown: counts.exhibitions > 0,
    },
    { href: "/learn-english", label: "Learn English", shown: true },
    { href: "/eat", label: "Eat", shown: true },
  ]
    .filter((shortcut) => shortcut.shown)
    .map(({ href, label }) => ({ href, label }));
}

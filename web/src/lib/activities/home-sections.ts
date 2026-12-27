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
  const sessions = activities
    .flatMap((activity) =>
      activity.dates.flatMap((date) =>
        getRecurringWeekdays(date).map((weekday) => ({
          occurrence: { activity, date },
          day: SHORT_WEEKDAYS[weekday],
          daysAway: (weekday - today + 7) % 7,
          time: formatTime(date.startsAt),
        })),
      ),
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

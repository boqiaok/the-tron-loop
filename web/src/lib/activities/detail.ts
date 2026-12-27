import { formatDayLabel, getDayKey } from "./format";
import { formatCadence, getRecurringWeekdays, getSeriesEnd } from "./occurrences";
import { getWeekRange, getWeekSlug } from "../dates/week-range";
import type { Activity, ActivityDate, Venue } from "@/types/activity";

/** The occurrence a detail page shows: the linked one, else the next upcoming. */
export function pickOccurrence(
  dates: ActivityDate[],
  dateId: string | undefined,
  now: Date = new Date(),
): ActivityDate | undefined {
  const sorted = [...dates].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    sorted.find((date) => date.id === dateId) ??
    sorted.find((date) => new Date(date.endsAt ?? date.startsAt) >= now) ??
    sorted.at(-1)
  );
}

/** Up to six other sessions that have not ended yet, soonest first. */
export function getOtherTimes(
  dates: ActivityDate[],
  current: ActivityDate,
  now: Date = new Date(),
): ActivityDate[] {
  return dates
    .filter(
      (date) =>
        date.id !== current.id && new Date(date.endsAt ?? date.startsAt) >= now,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 6);
}

export interface BackTarget {
  href: string;
  label: string;
  shortLabel: string;
}

/** Where "Back" goes: the What’s on scope that lists this occurrence. */
export function getBackTarget(
  date: Pick<ActivityDate, "startsAt" | "recurrenceRule"> | undefined,
  now: Date = new Date(),
): BackTarget {
  if (!date) {
    return { href: "/whats-on", label: "Back to what’s on", shortLabel: "What’s on" };
  }
  if (date.recurrenceRule) {
    return {
      href: "/whats-on?tier=regular",
      label: "Back to every week",
      shortLabel: "Every week",
    };
  }
  const start = new Date(date.startsAt);
  const thisWeek = getWeekRange(0, now);
  const nextWeek = getWeekRange(1, now);
  if (start >= new Date(thisWeek.from) && start < new Date(thisWeek.to)) {
    return { href: "/whats-on", label: "Back to this week", shortLabel: "This week" };
  }
  if (start >= new Date(nextWeek.from) && start < new Date(nextWeek.to)) {
    return {
      href: "/whats-on?scope=next-week",
      label: "Back to next week",
      shortLabel: "Next week",
    };
  }
  if (start < new Date(thisWeek.from)) {
    const weeksAgo = Math.ceil(
      (new Date(thisWeek.from).getTime() - start.getTime()) /
        (7 * 24 * 60 * 60 * 1000),
    );
    return {
      href: `/whats-on?scope=past&week=${getWeekSlug(getWeekRange(-weeksAgo, now))}`,
      label: "Back to past weeks",
      shortLabel: "Past weeks",
    };
  }
  return { href: "/whats-on", label: "Back to what’s on", shortLabel: "What’s on" };
}

export function getMapsUrl(venue: Venue): string {
  const query =
    venue.latitude != null && venue.longitude != null
      ? `${venue.latitude},${venue.longitude}`
      : [venue.name, venue.address, venue.city].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** OpenStreetMap's embeddable view, centred on the venue with a marker. */
export function getMapEmbedUrl(latitude: number, longitude: number): string {
  const bbox = [longitude - 0.008, latitude - 0.005, longitude + 0.008, latitude + 0.005]
    .map((value) => value.toFixed(5))
    .join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

/** Practical facts we actually hold, in reading order. */
export function getGoodToKnow(
  activity: Pick<Activity, "environment" | "scheduleMode" | "visitMinutes">,
): string[] {
  const facts: string[] = [];
  if (activity.environment === "indoor") facts.push("Indoors");
  if (activity.environment === "outdoor") facts.push("Outdoors");
  if (activity.environment === "mixed") facts.push("Indoors and outdoors");
  if (activity.scheduleMode === "window") {
    facts.push(
      activity.visitMinutes
        ? `Drop in any time, about ${activity.visitMinutes} minutes`
        : "Drop in any time",
    );
  } else {
    facts.push("Fixed session — arrive at the start");
  }
  return facts;
}

export function getSourceHost(sourceUrl: string | null): string | null {
  if (!sourceUrl) return null;
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * When the activity is on: its date, or for a repeating activity the days it
 * comes round on, because the stored date is only where the series began.
 */
export function formatWhen(
  date: Pick<ActivityDate, "startsAt" | "recurrenceRule">,
): string {
  if (!date.recurrenceRule) return formatDayLabel(date.startsAt);
  const days = getRecurringWeekdays(date).map((index) => WEEKDAY_NAMES[index]);
  const list =
    days.length > 1
      ? `${days.slice(0, -1).join(", ")} and ${days.at(-1)}`
      : days[0];
  const cadence = formatCadence(date);
  return cadence === "Weekly" ? `Every ${list}` : `${cadence} on ${list}`;
}

/** "18 Dec" for a series end such as "2026-12-18". */
export function formatSeriesEnd(end: string): string {
  return new Intl.DateTimeFormat("en-NZ", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${end}T00:00:00Z`));
}

/**
 * The day a repeating date last ran, when that day has passed: the group is
 * between terms and has no next session to show.
 */
export function getBreakSince(
  date: Pick<ActivityDate, "recurrenceRule">,
  now: Date = new Date(),
): string | null {
  const end = getSeriesEnd(date);
  return end !== null && end < getDayKey(now.toISOString()) ? end : null;
}

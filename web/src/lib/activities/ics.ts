import type { Activity, ActivityDate } from "@/types/activity";

/**
 * iCalendar file for one occurrence (RFC 5545). A repeating activity becomes a
 * repeating event in its own time zone, so it keeps its local time across
 * daylight saving.
 */
export function buildActivityIcs(
  activity: Pick<Activity, "title" | "summary" | "venue" | "sourceUrl">,
  date: Pick<
    ActivityDate,
    "id" | "startsAt" | "endsAt" | "isAllDay" | "recurrenceRule" | "timezone"
  >,
  now: Date = new Date(),
): string {
  const start = new Date(date.startsAt);
  const end = date.endsAt
    ? new Date(date.endsAt)
    : new Date(start.getTime() + 60 * 60 * 1000);
  const location = activity.venue
    ? [activity.venue.name, activity.venue.address, activity.venue.city]
        .filter(Boolean)
        .join(", ")
    : null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//whatson//Activity//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${date.id}@thetronloop`,
    `DTSTAMP:${utcStamp(now)}`,
    ...(date.isAllDay
      ? [`DTSTART;VALUE=DATE:${utcStamp(start).slice(0, 8)}`]
      : date.recurrenceRule
        ? [
            `DTSTART;TZID=${date.timezone}:${localStamp(start, date.timezone)}`,
            `DTEND;TZID=${date.timezone}:${localStamp(end, date.timezone)}`,
          ]
        : [`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`]),
    ...(date.recurrenceRule ? [`RRULE:${date.recurrenceRule}`] : []),
    `SUMMARY:${escapeText(activity.title)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    ...(activity.summary ? [`DESCRIPTION:${escapeText(activity.summary)}`] : []),
    ...(activity.sourceUrl ? [`URL:${activity.sourceUrl}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

function utcStamp(value: Date): string {
  return value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Wall-clock time in a zone, e.g. "20261014T190000". */
function localStamp(value: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}${part("month")}${part("day")}T${part("hour")}${part("minute")}${part("second")}`;
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 characters continue on the next line after a space. */
function fold(line: string): string {
  const parts: string[] = [];
  for (let index = 0; index < line.length; index += 74) {
    parts.push(line.slice(index, index + 74));
  }
  return parts.join("\r\n ");
}

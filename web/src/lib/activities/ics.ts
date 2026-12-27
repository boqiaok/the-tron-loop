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
    ? [
        activity.venue.name,
        activity.venue.address,
        // Many stored addresses already end with the city.
        activity.venue.address?.includes(activity.venue.city ?? "\n")
          ? null
          : activity.venue.city,
      ]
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
    ...(date.recurrenceRule
      ? [`RRULE:${toCalendarRule(date.recurrenceRule, date.timezone)}`]
      : []),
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

/**
 * The stored rule as RFC 5545 wants it beside a zoned DTSTART: an UNTIL given
 * as a day becomes the end of that local day in UTC. EXDATE is a separate
 * property there, not a rule part, so it is left out.
 */
function toCalendarRule(rule: string, timeZone: string): string {
  return rule
    .split(";")
    .filter((part) => part && !part.toUpperCase().startsWith("EXDATE="))
    .map((part) => {
      const match = /^UNTIL=(\d{4})(\d{2})(\d{2})$/i.exec(part);
      if (!match) return part;
      const [, year, month, day] = match.map(Number);
      // The end of the day read as UTC, then shifted by the zone's offset.
      const guess = Date.UTC(year, month - 1, day, 23, 59, 59);
      const local = localStamp(new Date(guess), timeZone);
      const shown = Date.UTC(
        Number(local.slice(0, 4)),
        Number(local.slice(4, 6)) - 1,
        Number(local.slice(6, 8)),
        Number(local.slice(9, 11)),
        Number(local.slice(11, 13)),
        Number(local.slice(13, 15)),
      );
      return `UNTIL=${utcStamp(new Date(guess - (shown - guess)))}`;
    })
    .join(";");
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

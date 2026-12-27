import { describe, expect, it } from "vitest";

import { buildActivityIcs } from "./ics";

describe("buildActivityIcs", () => {
  it("writes one escaped UTC event", () => {
    const ics = buildActivityIcs(
      {
        title: "Science Saturday; Build a Bot",
        summary: "Build, then take it home",
        venue: {
          id: "v",
          name: "Waikato Museum",
          address: "1 Grantham St",
          suburb: null,
          city: "Hamilton",
          latitude: null,
          longitude: null,
        },
        sourceUrl: "https://example.com/bot",
      },
      {
        id: "date-1",
        startsAt: "2026-09-26T01:00:00.000Z",
        endsAt: "2026-09-26T04:00:00.000Z",
        isAllDay: false,
        recurrenceRule: null,
        timezone: "Pacific/Auckland",
      },
      new Date("2026-09-20T00:00:00Z"),
    );

    expect(ics).toContain("DTSTART:20260926T010000Z\r\n");
    expect(ics).toContain("DTEND:20260926T040000Z\r\n");
    expect(ics).toContain("SUMMARY:Science Saturday\; Build a Bot\r\n");
    expect(ics).toContain(
      "LOCATION:Waikato Museum\\, 1 Grantham St\\, Hamilton\r\n",
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  });

  it("writes a weekly activity as a repeating event in local time", () => {
    const ics = buildActivityIcs(
      { title: "Agora Church Converse", summary: null, venue: null, sourceUrl: null },
      {
        id: "date-2",
        startsAt: "2026-10-14T06:00:00.000Z", // Wed 19:00 in Hamilton
        endsAt: "2026-10-14T07:30:00.000Z",
        isAllDay: false,
        recurrenceRule: "FREQ=WEEKLY;BYDAY=WE",
        timezone: "Pacific/Auckland",
      },
    );

    expect(ics).toContain("DTSTART;TZID=Pacific/Auckland:20261014T190000\r\n");
    expect(ics).toContain("DTEND;TZID=Pacific/Auckland:20261014T203000\r\n");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=WE\r\n");
  });

  it("ends a repeating event at the close of its last local day", () => {
    const ics = buildActivityIcs(
      { title: "Term group", summary: null, venue: null, sourceUrl: null },
      {
        id: "date-3",
        startsAt: "2027-02-03T06:00:00.000Z",
        endsAt: null,
        isAllDay: false,
        recurrenceRule: "FREQ=WEEKLY;BYDAY=WE;UNTIL=20270414;EXDATE=20270310",
        timezone: "Pacific/Auckland",
      },
    );

    // 14 Apr 2027 23:59:59 in Hamilton (UTC+12 after daylight saving ends)
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=WE;UNTIL=20270414T115959Z\r\n");
  });

  it("does not repeat a city the address already names", () => {
    const ics = buildActivityIcs(
      {
        title: "Corner",
        summary: null,
        venue: {
          id: "v",
          name: "Campus",
          address: "Knighton Road, Hamilton",
          suburb: null,
          city: "Hamilton",
          latitude: null,
          longitude: null,
        },
        sourceUrl: null,
      },
      {
        id: "date-4",
        startsAt: "2027-01-08T01:00:00.000Z",
        endsAt: null,
        isAllDay: false,
        recurrenceRule: null,
        timezone: "Pacific/Auckland",
      },
    );

    expect(ics).toContain("LOCATION:Campus\\, Knighton Road\\, Hamilton\r\n");
  });
});

import { describe, expect, it } from "vitest";

import {
  countEnglishSessions,
  getNextSession,
  groupEnglishSessions,
} from "./english-guide";
import type { Activity, ActivityDate } from "@/types/activity";

function date(id: string, startsAt: string, byDay: string): ActivityDate {
  return {
    id,
    startsAt,
    endsAt: null,
    timezone: "Pacific/Auckland",
    isAllDay: false,
    recurrenceRule: `FREQ=WEEKLY;BYDAY=${byDay}`,
  };
}

function activity(id: string, costType: string, dates: ActivityDate[]): Activity {
  return { id, title: id, category: "community", costType, venue: null, dates } as unknown as Activity;
}

// Times are NZST (UTC+12): 22:00Z is 10:00, 07:00Z is 19:00.
const corner = activity("corner", "free", [date("c", "2026-08-02T22:00:00.000Z", "MO")]);
const chartwell = activity("chartwell", "unknown", [date("h", "2026-08-04T07:00:00.000Z", "TU")]);
const shama = activity("shama", "paid", [
  date("s1", "2026-08-05T22:00:00.000Z", "WE,TH"),
  date("s2", "2026-08-06T07:00:00.000Z", "TH"),
]);
const all = [corner, chartwell, shama];

/** Tuesday 15 September 2026, 14:00 in Hamilton. */
const tuesdayAfternoon = new Date("2026-09-15T02:00:00Z");

describe("groupEnglishSessions", () => {
  it("starts from today and names today and tomorrow", () => {
    const groups = groupEnglishSessions(all, "all", tuesdayAfternoon);

    expect(groups.map((group) => group.label)).toEqual([
      "Today · Tuesday",
      "Tomorrow · Wednesday",
      "Thursday",
      "Monday",
    ]);
  });

  it("keeps only free groups, today's sessions or evening sessions", () => {
    const ids = (filter: "free" | "today" | "evening") =>
      groupEnglishSessions(all, filter, tuesdayAfternoon).flatMap((group) =>
        group.occurrences.map((occurrence) => occurrence.date.id),
      );

    expect(ids("free")).toEqual(["c"]);
    expect(ids("today")).toEqual(["h"]);
    expect(ids("evening")).toEqual(["h", "s2"]);
  });

  it("leaves finished sessions out of today", () => {
    const tuesdayNight = new Date("2026-09-15T09:00:00Z"); // 21:00

    expect(groupEnglishSessions(all, "today", tuesdayNight)).toEqual([]);
    expect(countEnglishSessions(all, tuesdayNight).today).toBe(0);
  });
});

describe("getNextSession", () => {
  it("is today's session while it has not started", () => {
    const next = getNextSession(all, tuesdayAfternoon);

    expect([next?.when, next?.occurrence.date.id]).toEqual(["Today", "h"]);
  });

  it("moves to tomorrow once today's sessions have started", () => {
    const tuesdayNight = new Date("2026-09-15T09:00:00Z"); // 21:00
    const next = getNextSession(all, tuesdayNight);

    expect([next?.when, next?.occurrence.date.id]).toEqual(["Tomorrow", "s1"]);
  });
});

describe("countEnglishSessions", () => {
  it("counts the sessions each filter shows", () => {
    expect(countEnglishSessions(all, tuesdayAfternoon)).toEqual({
      all: 5,
      today: 1,
      free: 1,
      evening: 2,
    });
  });
});

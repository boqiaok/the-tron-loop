import { describe, expect, it } from "vitest";

import {
  getComingUpHref,
  listComingUp,
  listEveryWeek,
  listShortcuts,
} from "./home-sections";
import type { Activity, ActivityDate } from "@/types/activity";

function date(id: string, startsAt: string, recurrenceRule: string | null = null): ActivityDate {
  return { id, startsAt, endsAt: null, timezone: "Pacific/Auckland", isAllDay: false, recurrenceRule };
}

function activity(id: string, dates: ActivityDate[]): Activity {
  return { id, title: id, category: "family", venue: null, dates } as unknown as Activity;
}

describe("listComingUp", () => {
  it("lists events from both weeks in date order, up to the limit", () => {
    const rows = listComingUp(
      [
        activity("gig", [date("g", "2026-10-03T06:00:00.000Z")]), // Sat 3 Oct 19:00
        activity("market", [date("m", "2026-09-25T21:00:00.000Z")]), // Sat 26 Sep 09:00
        activity("walk", [date("w", "2026-10-04T20:00:00.000Z")]),
      ],
      2,
    );

    expect(rows.map((row) => [row.day, row.occurrence.activity.id])).toEqual([
      ["Sat 26", "market"],
      ["Sat 3", "gig"],
    ]);
  });

  it("lists an event returned for both weeks once, on its first day", () => {
    const rows = listComingUp(
      [
        activity("market", [date("m1", "2026-09-25T21:00:00.000Z")]),
        activity("market", [date("m2", "2026-10-02T20:00:00.000Z")]),
      ],
      8,
    );

    expect(rows.map((row) => row.occurrence.date.id)).toEqual(["m1"]);
  });
});

describe("listEveryWeek", () => {
  it("starts with the next session from today and lists each activity once", () => {
    const thursday = new Date("2026-09-24T00:00:00Z");
    const rows = listEveryWeek(
      [
        activity("english", [date("e", "2026-08-04T06:00:00.000Z", "FREQ=WEEKLY;BYDAY=TU,TH")]),
        activity("chess", [date("c", "2026-08-05T06:00:00.000Z", "FREQ=WEEKLY;BYDAY=WE")]),
        activity("run", [date("r", "2026-08-07T19:00:00.000Z", "FREQ=WEEKLY;BYDAY=SA")]),
      ],
      4,
      thursday,
    );

    expect(rows.map((row) => [row.day, row.occurrence.activity.id])).toEqual([
      ["Thu", "english"],
      ["Sat", "run"],
      ["Wed", "chess"],
    ]);
  });
});

describe("listEveryWeek after a session has started", () => {
  it("moves today's started session behind the rest of the week", () => {
    // Thursday 20:00 in Hamilton; the English group started at 18:00.
    const thursdayEvening = new Date("2026-09-24T08:00:00Z");
    const rows = listEveryWeek(
      [
        activity("english", [date("e", "2026-08-06T06:00:00.000Z", "FREQ=WEEKLY;BYDAY=TH")]),
        activity("run", [date("r", "2026-08-07T19:00:00.000Z", "FREQ=WEEKLY;BYDAY=SA")]),
      ],
      4,
      thursdayEvening,
    );

    expect(rows.map((row) => [row.day, row.occurrence.activity.id])).toEqual([
      ["Sat", "run"],
      ["Thu", "english"],
    ]);
  });
});

describe("listShortcuts", () => {
  it("leaves out a shortcut whose list is empty this week", () => {
    const labels = listShortcuts({ family: 0, everyWeek: 11, exhibitions: 0 }).map(
      (shortcut) => shortcut.label,
    );

    expect(labels).toEqual([
      "Today",
      "This weekend",
      "Free",
      "Every week",
      "Learn English",
      "Eat",
    ]);
  });

  it("lists all seven when each has something", () => {
    expect(listShortcuts({ family: 2, everyWeek: 11, exhibitions: 13 })).toHaveLength(8);
  });
});

describe("getComingUpHref", () => {
  it("leads to this week when it has highlights, otherwise to next week", () => {
    expect(getComingUpHref(5)).toBe("/whats-on");
    expect(getComingUpHref(0)).toBe("/whats-on?scope=next-week");
  });
});

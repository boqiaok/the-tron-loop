import { describe, expect, it } from "vitest";

import { FOOD_GUIDES, getGuide, getTopPick } from "./guides";
import type { Evidence } from "./venues";

const STRONGEST_FIRST: Evidence[] = ["threads", "several", "single"];

describe("getGuide", () => {
  it.each(FOOD_GUIDES)("resolves every venue on $slug", (guide) => {
    const venues = getGuide(guide.slug)?.venues ?? [];
    expect(venues.map((venue) => venue.slug)).toEqual(guide.venueSlugs);
    expect(venues.length).toBeGreaterThanOrEqual(5);
    expect(venues.length).toBeLessThanOrEqual(6);
  });

  it("returns undefined for an unknown guide", () => {
    expect(getGuide("nope")).toBeUndefined();
  });
});

describe("FOOD_GUIDES", () => {
  it.each(FOOD_GUIDES)("leads $slug with its top pick", (guide) => {
    expect(getGuide(guide.slug)?.venues[0]).toBe(getTopPick(guide));
  });

  it.each(FOOD_GUIDES)("orders the rest of $slug by evidence", (guide) => {
    const ranks = (getGuide(guide.slug)?.venues ?? [])
      .slice(1)
      .map((venue) => STRONGEST_FIRST.indexOf(venue.evidence));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});

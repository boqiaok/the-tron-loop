import { describe, expect, it } from "vitest";

import { FOOD_GUIDES, getGuide } from "./guides";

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

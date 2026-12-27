import { describe, expect, it } from "vitest";

import { BEST_FOR, getMapsUrl, VENUES } from "./venues";

describe("VENUES", () => {
  it("records each venue once", () => {
    const slugs = VENUES.map((venue) => venue.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("gives each venue a reason with its own opening", () => {
    const openings = VENUES.map((venue) =>
      venue.why.toLowerCase().split(/\s+/).slice(0, 4).join(" "),
    );
    expect(new Set(openings).size).toBe(openings.length);
  });

  it.each(VENUES)("describes what sets $slug apart", (venue) => {
    expect(venue.why).not.toMatch(/^(several locals|recommended)/i);
    expect(BEST_FOR).toContain(venue.bestFor);
    if (venue.order) {
      expect(venue.order.length).toBeGreaterThanOrEqual(1);
      expect(venue.order.length).toBeLessThanOrEqual(3);
    }
  });
});

describe("getMapsUrl", () => {
  it("encodes a name containing an ampersand", () => {
    const url = getMapsUrl({
      name: "T&S Takeaways",
      address: "447 Grey St, Hamilton East",
    });
    expect(url).toContain("query=T%26S%20Takeaways%2C%20447%20Grey%20St");
    expect(new URL(url).searchParams.get("query")).toBe(
      "T&S Takeaways, 447 Grey St, Hamilton East, Hamilton, New Zealand",
    );
  });
});

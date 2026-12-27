import { describe, expect, it } from "vitest";

import { getMapsUrl, VENUES } from "./venues";

describe("VENUES", () => {
  it("records each venue once", () => {
    const slugs = VENUES.map((venue) => venue.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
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

import { describe, expect, it } from "vitest";

import { getGuide } from "./guides";
import { getVenueListJsonLd } from "./structured-data";

describe("getVenueListJsonLd", () => {
  it("lists the coffee guide's venues with their addresses", () => {
    const list = getVenueListJsonLd(getGuide("coffee")?.venues ?? []);

    expect(list["@type"]).toBe("ItemList");
    expect(list.itemListElement).toHaveLength(6);
    expect(list.itemListElement[0]).toMatchObject({
      position: 1,
      item: {
        "@type": "Restaurant",
        name: "Rocket Coffee Roasters",
        address: {
          "@type": "PostalAddress",
          streetAddress: "302 Barton St",
          addressLocality: "Hamilton",
        },
      },
    });
  });
});

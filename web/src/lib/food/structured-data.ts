import type { Venue } from "./venues";

/** schema.org ItemList of the restaurants on a guide, in page order. */
export function getVenueListJsonLd(venues: readonly Venue[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: venues.map((venue, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Restaurant",
        name: venue.name,
        address: {
          "@type": "PostalAddress",
          streetAddress: venue.address,
          addressLocality: "Hamilton",
          addressCountry: "NZ",
        },
      },
    })),
  };
}

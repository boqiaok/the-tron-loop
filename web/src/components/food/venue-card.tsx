"use client";

import { capture, type AnalyticsEvents } from "@/lib/analytics/posthog";
import type { FoodGuide } from "@/lib/food/guides";
import { getMapsUrl, type Venue } from "@/lib/food/venues";

type GuideSlug = FoodGuide["slug"];

export function VenueCard({ venue, guide }: { venue: Venue; guide: GuideSlug }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-[14px] border bg-card p-[18px] md:p-5">
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-meta">{venue.kind}</span>
        <h2 className="text-[19px] leading-[1.25] md:text-[21px]">
          {venue.name}
        </h2>
        <p className="text-sm text-secondary-foreground">{venue.address}</p>
      </div>
      <p className="text-[15px] leading-[1.6] text-body">{venue.why}</p>
      {venue.caveat ? (
        <p className="rounded-[10px] bg-sunken px-3 py-2 text-sm leading-[1.5] text-secondary-foreground">
          <span className="font-semibold">Worth knowing:</span> {venue.caveat}
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 pt-1 text-sm">
        <VenueLink href={getMapsUrl(venue)} venue={venue} guide={guide} link="map">
          Open in Maps
        </VenueLink>
        {venue.website ? (
          <VenueLink href={venue.website} venue={venue} guide={guide} link="website">
            Website
          </VenueLink>
        ) : null}
        <VenueLink href={venue.source.url} venue={venue} guide={guide} link="source">
          Source: {venue.source.label}
        </VenueLink>
      </div>
    </article>
  );
}

/** A venue's outside link, opened in a new tab and counted as a venue click. */
export function VenueLink({
  href,
  venue,
  guide,
  link,
  children,
}: {
  href: string;
  venue: Venue;
  guide: GuideSlug;
  link: AnalyticsEvents["venue_click"]["link"];
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() =>
        capture("venue_click", { venue_slug: venue.slug, guide, link })
      }
      className="font-medium text-action"
    >
      {children}
    </a>
  );
}

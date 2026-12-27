"use client";

import {
  Coffee,
  Croissant,
  EggFried,
  Heart,
  Sandwich,
  ShoppingBag,
  ThumbsUp,
  TriangleAlert,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import { capture, type AnalyticsEvents } from "@/lib/analytics/posthog";
import type { FoodGuide } from "@/lib/food/guides";
import {
  getMapsUrl,
  type BestFor,
  type Evidence,
  type Venue,
} from "@/lib/food/venues";
import { cn } from "@/lib/utils";

type GuideSlug = FoodGuide["slug"];

const BEST_FOR_ICONS: Record<BestFor, LucideIcon> = {
  "Coffee stop": Coffee,
  Brunch: EggFried,
  Pastries: Croissant,
  "Quick lunch": Sandwich,
  Takeaway: ShoppingBag,
  "Casual dinner": Utensils,
  "Date night": Heart,
  Groups: Users,
};

/** The dot is filled, half filled or an outline, from strongest to weakest. */
const EVIDENCE: Record<Evidence, { label: string; dot: string }> = {
  threads: { label: "Named across several local threads", dot: "bg-current" },
  several: {
    label: "Recommended by several locals",
    dot: "bg-linear-to-r from-current from-50% to-transparent to-50%",
  },
  single: { label: "One detailed recommendation", dot: "" },
};

export function VenueCard({ venue, guide }: { venue: Venue; guide: GuideSlug }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-[14px] border bg-card p-[18px] md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] text-meta">{venue.kind}</span>
        <BestForLabel bestFor={venue.bestFor} />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-[19px] leading-[1.25] md:text-[21px]">
          {venue.name}
        </h2>
        <p className="text-sm text-secondary-foreground">{venue.address}</p>
      </div>
      <OrderLine order={venue.order} />
      <p className="text-[15px] leading-[1.6] text-body">{venue.why}</p>
      <EvidenceLine evidence={venue.evidence} />
      <MixedViews caveat={venue.caveat} />
      <VenueLinks venue={venue} guide={guide} />
    </article>
  );
}

/** The guide's first choice: a full-width card that opens with the reason. */
export function TopPickCard({
  venue,
  reason,
  guide,
}: {
  venue: Venue;
  reason: string;
  guide: GuideSlug;
}) {
  return (
    <article className="grid gap-6 rounded-[18px] border-2 border-action bg-accent p-5 md:grid-cols-[1.35fr_1fr] md:gap-10 md:p-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-action px-3 py-1 text-sm font-semibold text-white">
            <ThumbsUp aria-hidden="true" className="size-3.5" />
            Top pick
          </span>
          <span className="text-sm text-secondary-foreground">{venue.kind}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[28px] leading-[1.1] tracking-[-0.03em] md:text-[38px]">
            {venue.name}
          </h2>
          <p className="text-[15px] text-secondary-foreground">
            {venue.address}
          </p>
        </div>
        <p className="text-[17px] leading-[1.5] font-medium md:text-[20px]">
          {reason}
        </p>
      </div>
      <div className="flex flex-col items-start gap-3 rounded-[14px] bg-card p-[18px] md:p-5">
        <BestForLabel bestFor={venue.bestFor} />
        <OrderLine order={venue.order} />
        <p className="text-[15px] leading-[1.6] text-body">{venue.why}</p>
        {/* The reason above already says why it leads, so no evidence line. */}
        <MixedViews caveat={venue.caveat} />
        <VenueLinks venue={venue} guide={guide} />
      </div>
    </article>
  );
}

function BestForLabel({ bestFor }: { bestFor: BestFor }) {
  const Icon = BEST_FOR_ICONS[bestFor];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[13px] font-medium text-secondary-foreground">
      <Icon aria-hidden="true" className="size-3.5" />
      <span>
        <span className="sr-only">Best for: </span>
        {bestFor}
      </span>
    </span>
  );
}

function OrderLine({ order }: { order: Venue["order"] }) {
  if (!order) return null;
  return (
    <p className="border-l-[3px] border-action pl-3 text-base leading-[1.45] font-medium text-foreground">
      <span className="text-action-hover">Order:</span> {order.join(", ")}
    </p>
  );
}

function EvidenceLine({ evidence }: { evidence: Evidence }) {
  const { label, dot } = EVIDENCE[evidence];
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-secondary-foreground">
      <span
        aria-hidden="true"
        className={cn(
          "size-3 shrink-0 rounded-full border-[1.5px] border-current text-free-foreground",
          dot,
        )}
      />
      {label}
    </p>
  );
}

function MixedViews({ caveat }: { caveat: Venue["caveat"] }) {
  if (!caveat) return null;
  return (
    <p className="flex gap-2 rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2 text-sm leading-[1.5] text-amber-800">
      <TriangleAlert aria-hidden="true" className="mt-[3px] size-3.5 shrink-0" />
      <span>
        <span className="font-semibold">Mixed views:</span> {caveat}
      </span>
    </p>
  );
}

function VenueLinks({ venue, guide }: { venue: Venue; guide: GuideSlug }) {
  return (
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
      // The padding and negative margin give a 40px tap area without moving the text.
      className="-my-2.5 inline-block py-2.5 font-medium text-action"
    >
      {children}
    </a>
  );
}

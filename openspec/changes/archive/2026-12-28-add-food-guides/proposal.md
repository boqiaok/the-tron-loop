# Proposal

## Why

GOALS.md puts "get more people using whatson" first, and the December 2026
Growth dashboard shows 6 monthly visitors from New Zealand. Every public page
today is about events, and an event page stops being searched for the day
after the event. People look for where to eat in Hamilton all year, and a
short list of good places is easier to pass around a student group chat than
a week of listings.

In October 2026 Asher researched Hamilton food from ten r/thetron threads and
one local guide, checked each place on Google Maps, and wrote up about 60
venues with the reason each was recommended. That work has not been
published. This change publishes the strongest 23 as four short guides.

## What Changes

- Add a guide hub at `/eat` and four guides: `/eat/coffee`, `/eat/cheap-eats`,
  `/eat/asian` and `/eat/dinner`. Each guide lists five or six venues.
- Each venue shows its name, kind, address, one sentence on why locals
  recommend it, an optional caveat, a map link, a link to the community thread
  the recommendation comes from, and its website when it has one.
- Guides show no star ratings, prices or opening hours. Each guide shows the
  date its venues were last checked.
- Venue and guide content lives in typed data files in `web/`. There is no
  database table, API endpoint or admin screen.
- Add the guides to the sitemap, add an "Eat" link to the footer, and emit
  `ItemList` structured data on each guide.
- Record a `venue_click` analytics event when a visitor opens a venue's map,
  source thread or website.

Two items are on the GOALS.md "Ask Asher first" list, and merging this
proposal is the approval for both:

- **A new source.** r/thetron threads are linked as the evidence for each
  recommendation. Nothing is scraped at run time and no comment is quoted.
- **Product scope.** GOALS.md describes whatson as a guide to events and
  activities. Asher updates that line when this merges.

## Capabilities

### New Capabilities

- `food-guides`: the public guides to places to eat and drink in Hamilton,
  what each venue entry shows, and how the guides are found.

### Modified Capabilities

- `visitor-analytics`: adds the `venue_click` event.

## Impact

- **Web, new**: `lib/food/venues.ts`, `lib/food/guides.ts`,
  `lib/food/structured-data.ts`, `components/food/venue-card.tsx`,
  `app/(public)/eat/page.tsx`, `app/(public)/eat/[guide]/page.tsx`.
- **Web, edited**: `app/sitemap.ts`, `components/layout/site-footer.tsx`,
  `lib/analytics/posthog.ts`.
- **Docs**: `docs/analytics.md` gains the new event. A new `docs/food-guides.md`
  explains how to add, recheck and remove a venue.
- **Server and database**: none.
- **Size**: about 170 lines of venue data and 230 lines of code and tests.
- **Upkeep**: restaurants close and move. The guides need a recheck about
  every three months, which is a manual task described in the new doc.
- **Open proposals**: `add-seasonal-pages` is still open, so this is the
  second open proposal, which is the limit.

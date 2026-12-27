## Why

On 28 December 2026 the live home page showed "0 activities", "See all 0
highlights" and "0 one-off events", while the site held 11 weekly sessions,
13 exhibitions, 28 activities for the following week and four food guides.
The page only looks at one-off events in the coming weekend and summarises
everything else as counts on three link cards, so a quiet week makes the whole
site look empty. A first-time visitor sees no listing, no recommendation and
no way to search.

## What Changes

- The home page becomes a feed of real listings instead of counts. In order:
  a search field and shortcut links, the editors' picks when published,
  "Coming up" (one-off events from today to the end of next week), "Every
  week", "Exhibitions on now" and "Where to eat".
- A section with nothing in it is left out. The page never prints a zero
  count.
- The search field submits to the existing listing page, which already
  searches activities, venues and suburbs.
- The weekend-only block with its client-side filter chips and the three
  count cards are removed. Filtering stays on `/whats-on`, one click away
  through the shortcuts.
- **BREAKING**: the header gains a fourth destination, "Eat" (`/eat`). On
  mobile the tab bar has three tabs: This week, What’s on, Eat.
- `/whats-on` opened without a `tier` parameter shows "Everything" when the
  week has no highlights, instead of an empty Highlights tab.

Not in this change: moving the full listing explorer onto `/` (see
design.md), share preview images, new analytics events, and any server or
database change.

## Capabilities

### New Capabilities

- `whats-on-listing`: which tab the listing page opens on.

### Modified Capabilities

- `home-page`: the home page content and the header destinations change. The
  "no text field" scenario is replaced, because a search field is now wanted.

## Impact

- `web/src/app/(public)/page.tsx`, `web/src/components/home/` (rewrite
  `home-page.tsx`, delete `weekend-picks.tsx`, keep `weekly-picks.tsx`).
- `web/src/components/layout/site-header.tsx`.
- `web/src/app/(public)/whats-on/page.tsx` and `web/src/lib/activities/filters.ts`.
- Reads existing endpoints only: `/activities`, `/activities/regular`,
  the weekly guide. No API, schema or migration change.
- `GOALS.md` still describes the old home page; its owner updates it.

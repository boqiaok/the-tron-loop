## Why

Every venue card on the food guides has the same size, the same structure and
nearly the same sentence ("Several locals recommend it for…"). Nothing says
which place to try first, what to order or what kind of meal it suits, so a
guide reads as a flat list of names rather than a recommendation. The research
behind the guides already records the dishes locals name, how widely each
place is recommended and where opinions differ; the pages do not show it.

## What Changes

- Each guide names one **top pick** with a sentence on why. It is shown first
  in a larger card. The remaining venues follow in order of how strongly they
  are recommended.
- Each venue shows **what to order** on its own line when the research names
  dishes, a **best for** label (for example "Quick lunch", "Date night",
  "Groups"), and **how widely it is recommended** ("Named across several local
  threads", "Recommended by several locals", "One detailed recommendation").
- The venue's `why` sentence is rewritten so each one says something only true
  of that venue, without the repeated opening.
- A caveat is shown as "Mixed views" in a warning colour instead of the same
  grey as the rest of the card.
- Guide cards on `/eat` and in the home page's "Where to eat" section name the
  guide's top pick.

Still excluded: star ratings, review counts, prices, opening hours and photos.
Ratings and prices go stale and are barred by the existing spec; photos need a
licensed source. Numbered rankings are also excluded, because the evidence
supports "first choice" and "strongly recommended", not a strict 1 to 6 order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `food-guides`: adds requirements for what sets a venue apart, a top pick
  and order per guide, distinct reasons, and guide cards that name the top
  pick. No existing requirement changes.

## Impact

- `web/src/lib/food/venues.ts`, `guides.ts` and their tests: new fields and
  rewritten copy for 22 venues.
- `web/src/components/food/venue-card.tsx`, `web/src/app/(public)/eat/page.tsx`,
  `web/src/app/(public)/eat/[guide]/page.tsx`, the "Where to eat" cards in
  `web/src/components/home/home-page.tsx`.
- `docs/food-guides.md`: how to choose a top pick and fill the new fields.
- No server, API, database, analytics or dependency change.
- The top picks are an editorial call. design.md lists the four that Asher
  confirmed.

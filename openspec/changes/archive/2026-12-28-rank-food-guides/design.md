## Context

Guides are static pages built from typed data in `web/src/lib/food/`. A
`Venue` has `kind`, `address`, `why`, an optional `caveat`, a `source` and an
optional `website`. A `FoodGuide` lists `venueSlugs`. `VenueCard` renders every
venue the same way in a two-column grid.

The research notes (outside the repository) record, per venue, the dishes
commenters named, whether the recommendation came from several people or
several threads, and any dissent. They do not record exact mention counts.

## Goals / Non-Goals

**Goals:**

- A visitor can tell within a few seconds which place a guide recommends
  first and why.
- Each card has a line that is different from every other card's.
- Nothing shown needs re-checking more often than the venues already do.

**Non-Goals:**

- Ratings, prices, hours, photos, maps or user reviews.
- A scoring system or automatic ranking.
- A page per venue.

## Decisions

### Data shape

`Venue` gains:

- `order?: readonly string[]`: one to three dishes or drinks that commenters
  named. Omitted when the research names none.
- `bestFor: BestFor`: one value from a fixed list, so labels stay consistent
  and can be styled. Initial list: `"Coffee stop"`, `"Brunch"`, `"Pastries"`,
  `"Quick lunch"`, `"Takeaway"`, `"Casual dinner"`, `"Date night"`, `"Groups"`.
- `evidence: "threads" | "several" | "single"`: recommended in more than one
  thread, by several people in one thread, or in one detailed recommendation.
  A three-step scale is all the research supports; exact counts would be
  invented.

`FoodGuide` gains `topPick: { slug: string; reason: string }`. `venueSlugs`
stays the single ordered list and is documented as "strongest first". The top
pick must be its first entry, enforced by a test.

`why` stays one or two sentences and must not open with "Several locals" or
"Recommended". A test rejects two venues with the same first four words.

### Layout

- The top pick is a full-width card above the grid with a "Top pick" label,
  the guide's `reason` as its lead sentence, and the same fields as other
  cards.
- Other cards keep the two-column grid. Inside a card, in order: `kind` and
  `bestFor` label, name, address, "Order:" line in the foreground colour and
  medium weight, `why`, evidence line with a filled, half or outline dot,
  "Mixed views" caveat, links.
- No numbers. Order is conveyed by position and by the evidence line.
- Evidence and best-for are text with a small marker, never colour alone.

### Guide cards

`/eat` and the home page's "Where to eat" cards add one line: "Top pick:
<venue name>". Both read it from `FOOD_GUIDES`, so there is one source.

### Top picks

Taken from the research and confirmed by Asher on 28 December 2026.

| Guide | Top pick | Reason from the research |
| --- | --- | --- |
| Coffee | Rocket Coffee Roasters | Named by several people in the coffee thread; the choice when coffee is the point |
| Cheap eats | Bite The Pie | Specific pies named, and a commenter went and confirmed them |
| Asian | Penang Street Food | Several diners, four dishes named |
| Dinner | Thyme Square | Recommended across threads for dates and celebrations |

### Dishes recorded in the research

Penang Street Food: laksa, char kway teow, nasi lemak. Rice Rice Baby: bánh
mì. Waikato Udon: udon. Shanxi Noodles: spicy beef thick noodles, tofu.
Japanese Donburi-Ya: katsu donburi. Breeze: butter chicken, lamb rogan josh,
garlic naan. Kopi Cafe: muffins. La Promesse: pain au chocolat. Cream Eatery:
smash burger, cake. i Japanese Cafe: chicken katsu. Bite The Pie: brisket
double cheese, brisket jalapeño. NorthEnd FoodBar: steak and mushroom pie.
Lunchbar Eighty8: boil-up pie. T&S Takeaways: fish and chips, with a
gluten-free option to confirm. El Mexicano Zapata Cantina: nachos. Last Place
Bar: smash burger. No dish is recorded for Rocket, Brown Lightning Bros, Hayes
Common, Thyme Square, Gothenburg or Mr. Pickles, so they show no "Order" line.

## Risks / Trade-offs

- A top pick is an opinion presented under the site's name → the reason is
  shown beside it, the source link stays, and the choice is confirmed by the
  owner.
- "Order" lines go stale when menus change → they join the quarterly venue
  recheck in `docs/food-guides.md`.
- Venues without an "Order" line look thinner → their `why` carries the
  distinguishing detail instead.

## Open Questions

None.

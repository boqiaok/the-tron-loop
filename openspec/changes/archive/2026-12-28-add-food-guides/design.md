# Design

## Context

See proposal.md for the motivation. Relevant facts about the current code:

- `/learn-english` is a Server Component landing page with its own metadata
  and canonical address. The guides follow the same pattern.
- `web/src/lib/activities/structured-data.ts` builds schema.org JSON-LD for
  activity pages. The guides add a small sibling for `ItemList`.
- `web/src/lib/analytics/posthog.ts` holds the typed list of custom events,
  and `OutboundLink` in `components/activity-detail/detail-actions.tsx` is
  the existing client component that records a click and then follows a link.
- `web/src/app/sitemap.ts` returns a hand-written list of static pages
  followed by activity pages.

The source material is a research note Asher wrote on 6 October 2026. It is
not in the repository, so the launch content is copied into this document
under "Launch content".

## Goals / Non-Goals

**Goals:**

- Four indexable guides and a hub, built from static data, that a reader can
  trust because each entry names its evidence.
- Content that one person can recheck in under an hour.

**Non-Goals:**

- A restaurant directory with search, filters, a map view or a page per venue.
- Ratings, prices, opening hours, menus, photos or bookings.
- A Chinese-language version. The guides are in English like the rest of the
  site; a translated post for other channels is promotion work, not this
  change.
- Linking venues from activity pages ("eat nearby"). It needs venue
  coordinates and is a separate proposal.
- Admin editing. Content changes go through a pull request.

## Decisions

### Content is typed data in the web app, not database rows

Two modules hold all content:

```ts
// web/src/lib/food/venues.ts
export interface Venue {
  slug: string;
  name: string;
  kind: string;          // "Coffee roaster", "Malaysian", "Pies"
  address: string;       // street address, with suburb when not central
  why: string;           // one sentence, paraphrased, no quotation
  caveat?: string;       // a dissenting view or a practical warning
  source: { label: string; url: string };
  website?: string;
}
export const VENUES_CHECKED_ON = "2027-01-12"; // set when task 1.1 is done
export const VENUES: readonly Venue[];

// web/src/lib/food/guides.ts
export interface FoodGuide {
  slug: "coffee" | "cheap-eats" | "asian" | "dinner";
  title: string;         // page <h1>
  metaTitle: string;
  description: string;   // meta description
  intro: string;
  venueSlugs: readonly string[];
}
export const FOOD_GUIDES: readonly FoodGuide[];
export function getGuide(slug: string): { guide: FoodGuide; venues: Venue[] } | undefined;
```

A guide refers to venues by slug, so a venue that sits on two guides is
written once. A unit test asserts that every `venueSlugs` entry resolves and
that venue slugs are unique, which turns a typo into a failing test rather
than a missing card.

Alternative considered: `venue` and `guide` tables with an admin screen, as
activities have. Rejected. Twenty-three rows that change four times a year do
not justify two entities, a migration, DTOs, endpoints and an admin form, and
AGENTS.md asks for the simplest implementation that meets the requirement.
If the guides earn traffic and grow past what a file can hold comfortably,
moving them to the database is a later change with evidence behind it.

### One checked date for the whole data set

`VENUES_CHECKED_ON` is a single constant. A recheck covers every venue in one
sitting, so a date per venue would be twenty-three copies of the same value.

### No ratings, even though the research recorded them

The research note has Google ratings and review counts from October 2026.
They are not published, for two reasons. They are already months old and
change weekly, and republishing Google Maps ratings outside the Maps Platform
is restricted by its terms. The rating threshold did its job as a
selection filter. The page shows the reason and the source instead.

### The maps link is derived, not stored

`getMapsUrl(venue)` builds
`https://www.google.com/maps/search/?api=1&query=<name>, <address>, Hamilton, New Zealand`.
It needs no API key, and there is one fewer field to keep correct.

### Guide pages are statically generated

`app/(public)/eat/[guide]/page.tsx` exports `generateStaticParams` from
`FOOD_GUIDES` and sets `dynamicParams = false`, so an unknown guide is a 404
without any lookup code. The pages make no API call, so they render at build
time and do not depend on the server being up.

### A new `venue_click` event, not a wider `outbound_click`

`outbound_click` is typed as `{ activity_slug: string }` and means "a visitor
left for an organiser's listing". Venue links are a different action with
different properties (`venue_slug`, `guide`, `link`). A second event keeps
both types exact. `VenueLink` is a small client component beside `VenueCard`
that calls `capture("venue_click", …)` and lets the browser follow the link.

### Footer link only

The header keeps its three destinations. The footer gains "Eat" next to
"Learn English", which gives every page an internal link to the hub.
Alternative considered: a fourth header item. Rejected until the guides show
they are used; the header is small on mobile.

### Reasons are paraphrased and every entry links its thread

`why` is written in the site's own words from what several commenters said.
No Reddit comment is quoted, and no username appears. The source link lets a
reader judge the evidence. Words such as "best" and "everyone" are avoided,
because a thread of recommendations is not a ranking.

## Launch content

Addresses and reasons come from the October 2026 research note. Task 1.1
rechecks each venue before it is published.

Source threads (label → URL):

- Coffee thread → `https://www.reddit.com/r/thetron/comments/1whmy4q/wheres_the_best_coffee/`
- Must-try spots thread → `https://www.reddit.com/r/thetron/comments/1s22xjd/best_eats_in_hamilton_share_your_must_try_spots/`
- Favourite places thread → `https://www.reddit.com/r/thetron/comments/1ux1i7y/wheres_your_favourite_place_to_eat_in_hamilton/`
- Pie thread → `https://www.reddit.com/r/thetron/comments/1u9s82h/best_pie_in_hamilton/`
- Fish and chips thread → `https://www.reddit.com/r/thetron/comments/1t1hxv4/best_fish_and_chips_in_hamilton/`
- Indian thread → `https://www.reddit.com/r/thetron/comments/1tjvj2x/whats_your_goto_indian_restaurant_in_hamilton/`

### `/eat/coffee` — Coffee and bakeries in Hamilton

| Venue | Kind | Address | Why | Caveat | Source |
|---|---|---|---|---|---|
| Rocket Coffee Roasters | Coffee roaster | 302 Barton St | Named by several locals in the city's coffee thread. Go when the coffee itself is the point. | | Coffee thread |
| Brown Lightning Bros (Raglan Roast) | Coffee | 539 Te Rapa Rd | Recommended in more than one local thread for its coffee and its relaxed room. | | Coffee thread |
| Kopi Cafe | Cafe | Riverbank Lane, 298 Victoria St | Recommended across threads for coffee, muffins, food and friendly staff. | | Coffee thread |
| La Promesse Bake House | French bakery | 5 Ward St | Locals recommend the pastries and the service, and name the pain au chocolat. | | Favourite places thread |
| Cream Eatery | Cafe | 14 Garden Place | Recommended for lunch with coffee and cake. The smash burger gets a mention too. | | Must-try spots thread |
| Hayes Common | Brunch | 33 Jellicoe Dr | Several locals recommend it for brunch. | Some locals think it is not as good as it was. | Must-try spots thread |

Hayes Common's website is `https://www.hayescommon.co.nz/`.

### `/eat/cheap-eats` — Cheap eats in Hamilton

| Venue | Kind | Address | Why | Caveat | Source |
|---|---|---|---|---|---|
| Shanxi Noodles | Chinese noodles | 17 Edinburgh Rd, Hillcrest | Several locals recommend the noodles and tofu, and name the spicy beef thick noodles. It is close to the university. | | Must-try spots thread |
| i Japanese Cafe | Japanese lunch | 567 Victoria St | Often named for a Japanese lunch, with praise for the chicken katsu, the portions and the value. | | Must-try spots thread |
| Bite The Pie Bakery & Café | Pies | 39A Vercoe Rd, Beerescourt | Locals name the brisket double cheese and brisket jalapeño pies, and one who followed the tip came back to agree. | | Pie thread |
| NorthEnd FoodBar & Bakery | Pies and bakery | 707 Te Rapa Rd | Several locals recommend it in the pie thread, steak and mushroom by name. | | Pie thread |
| Lunchbar Eighty8 | Lunch bar | 88 Rimu St, Maeroa | Recommended by several locals, and known for its boil-up pie. | | Pie thread |
| T&S Takeaways | Fish and chips | 447 Grey St, Hamilton East | Recommended in both the fish and chips thread and the general food threads, with gluten-free fish and chips mentioned. | Opinions on price differ. Confirm gluten-free options with the shop. | Fish and chips thread |

### `/eat/asian` — Asian food in Hamilton

| Venue | Kind | Address | Why | Caveat | Source |
|---|---|---|---|---|---|
| Penang Street Food | Malaysian | 941A Victoria St | Several diners recommend it, naming the laksa, char kway teow and nasi lemak. | | Must-try spots thread |
| Rice Rice Baby | Vietnamese | 21/20 Clyde St, Hamilton East | Several locals recommend it for bánh mì, fair prices and an easygoing room. | | Favourite places thread |
| Waikato Udon | Japanese udon | 395 Grey St | Recommended independently by several locals for its udon and its family-run feel. | | Must-try spots thread |
| Shanxi Noodles | (same venue as above) | | | | |
| Japanese Donburi-Ya | Japanese rice bowls | 789 Victoria St | A lunch pick for donburi and katsu. | Locals say it mainly opens for weekday lunch. | Favourite places thread |
| Breeze Indian Restaurant | Indian | 16 Hood St | A local took the thread's advice and reported back happy, naming the butter chicken, lamb rogan josh and garlic naan. | | Indian thread |

### `/eat/dinner` — Dinner in Hamilton: date nights and celebrations

| Venue | Kind | Address | Why | Caveat | Source |
|---|---|---|---|---|---|
| Thyme Square | Dinner | 259 Grey St | Recommended in more than one thread as a smarter dinner for a date or a celebration. | | Favourite places thread |
| Gothenburg | Dinner | 17 Grantham St | Named in several local threads as a place for a group dinner. | Locals put it at the pricier end. | Favourite places thread |
| El Mexicano Zapata Cantina | Mexican | 211 Victoria St | Recommended in more than one thread. The nachos come up again and again. | | Must-try spots thread |
| Little Honey Eatery | Dinner | 217 Victoria St | Diners describe inventive dishes and chatting with the chef. | Expect a higher bill. | Must-try spots thread |
| Mr. Pickles | Shared plates | Riverbank Lane, 298 Victoria St | Several locals recommend the food for a shared dinner. | Some report uneven service. | Must-try spots thread |
| Last Place Bar | Burgers and bar | 54 Collingwood St | The smash burger is named in several local comments. | | Favourite places thread |

## Risks / Trade-offs

- [A venue closes or moves and the guide keeps recommending it] → The checked
  date is shown on every guide, the reader is told to confirm, and
  `docs/food-guides.md` describes a quarterly recheck. Removing a venue is a
  one-line change.
- [The research is three months old at launch] → Task 1.1 rechecks every
  venue and drops any that cannot be confirmed open at the listed address.
  A guide may launch with five venues, not fewer.
- [A thread is deleted and a source link breaks] → The recheck opens each
  source link. A venue whose only evidence is gone is removed or re-sourced.
- [A venue objects to its caveat] → Caveats restate what several commenters
  said and link to the thread. The About page already has a contact address.
- ["Cheap eats" implies prices the page does not show] → The guide's intro
  says these are casual lunch and takeaway places and gives no figures.
- [Four thin pages could read as low-value to search engines] → Each entry
  has an original sentence, an address and a source, and each guide has its
  own intro. If a guide does not earn impressions in Search Console after two
  months, remove or merge it.

## Migration Plan

One deploy, no data migration. Rollback is a revert of the merge commit.

## Open Questions

- Which guide earns search impressions first. This decides what the next
  guide is (pies and fish and chips, brunch, or vegan) and does not change
  this design.

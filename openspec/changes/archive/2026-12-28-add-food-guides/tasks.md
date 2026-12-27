# Tasks

## 1. Venue and guide data

- [x] 1.1 Recheck all 23 venues in design.md "Launch content": confirm on the venue's own site or a maps listing that it is open at the listed address, and that its source thread still loads. Drop any venue that fails, keeping at least five per guide; verify by listing the outcome for each venue in the pull request description
- [x] 1.2 Create `web/src/lib/food/venues.ts` with the `Venue` type, `VENUES`, `VENUES_CHECKED_ON` set to the date of task 1.1, and `getMapsUrl(venue)`; verify a unit test asserts unique slugs and that `getMapsUrl` URL-encodes a name containing `&`
- [x] 1.3 Create `web/src/lib/food/guides.ts` with `FoodGuide`, `FOOD_GUIDES` and `getGuide(slug)`; verify a unit test asserts every `venueSlugs` entry resolves, each guide has five or six venues, and `getGuide("nope")` returns `undefined`
- [x] 1.4 Write `docs/food-guides.md` covering how to add, recheck and remove a venue and the rules for `why` and `caveat` (paraphrase, no quotation, no ratings or prices); verify its steps match the file names and fields from 1.2 and 1.3

## 2. Analytics event

- [x] 2.1 Add `venue_click: { venue_slug: string; guide: string; link: "map" | "source" | "website" }` to `AnalyticsEvents` in `web/src/lib/analytics/posthog.ts` and add it to the event table in `docs/analytics.md`; verify a test in `posthog.test.ts` shows `capture("venue_click", …)` sends exactly those three properties

## 3. Guide pages

- [x] 3.1 Create `web/src/components/food/venue-card.tsx` with `VenueCard` and the client component `VenueLink`, which records `venue_click` and follows the link in a new tab; verify in the browser that a card with a caveat and a website, and a card with neither, both lay out cleanly at mobile and desktop widths
- [x] 3.2 Create `web/src/lib/food/structured-data.ts` returning an `ItemList` of `Restaurant` items with name and `PostalAddress`; verify a unit test checks the item count and one item's address for the coffee guide
- [x] 3.3 Create `web/src/app/(public)/eat/[guide]/page.tsx` with `generateStaticParams`, `dynamicParams = false`, per-guide metadata and canonical, the intro, the venue cards, the JSON-LD, the "Last checked" line with the note to confirm details, and links to the other guides; verify `/eat/coffee` renders one card per venue and `/eat/nope` returns 404
- [x] 3.4 Create `web/src/app/(public)/eat/page.tsx` as the hub, with its own metadata and a card per guide showing the title, intro and venue count; verify all four links work in the browser
- [x] 3.5 Verify on `/eat/dinner` that no rating, review count, price or opening hours appears

## 4. Discovery

- [x] 4.1 Add `/eat` and the four guide addresses to `web/src/app/sitemap.ts`, generated from `FOOD_GUIDES`; verify `/sitemap.xml` lists all five
- [x] 4.2 Add an "Eat" link to `site-footer.tsx` after "Learn English"; verify it appears on `/about` and the footer still wraps cleanly on a 375px-wide screen

## 5. Integration checks

- [x] 5.1 Verify `pnpm lint`, `pnpm build` and `pnpm test` pass from the repository root, and that the build output lists `/eat` and the four guides as static pages

## Workflow follow-up

- Asher updates the Product line in `GOALS.md` to mention places to eat.
- After deploy, submit the sitemap in Google Search Console and add `venue_click` to the "Key actions" insight on the PostHog Growth dashboard.
- Run `openspec archive add-food-guides --yes` once the checks pass, then open the pull request.
- Recheck the venues in April 2027.

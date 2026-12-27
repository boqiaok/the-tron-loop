## 1. Home page data

- [ ] 1.1 In `web/src/app/(public)/page.tsx`, fetch highlights from today to the Sunday of next week (limit 8, date order), weekly sessions, this week's exhibitions (limit 4) and the weekly guide; drop the weekend, filter-option and next-week-count requests
- [ ] 1.2 Add a tested helper that picks the "Coming up" link target: this week when it has highlights, otherwise next week

## 2. Home page sections

- [ ] 2.1 Rewrite `home-page.tsx` as ordered sections (picks, Coming up, Every week, Exhibitions on now, Where to eat) reusing `ActivityRow`, the exhibition card and `FOOD_GUIDES`
- [ ] 2.2 Omit empty sections and show the single fallback sentence when no activity section has items
- [ ] 2.3 Add the GET search form (`q`, `tier=all`) and the seven shortcut links
- [ ] 2.4 Delete `weekend-picks.tsx`, the `TierCard` code and anything only they used

## 3. Header

- [ ] 3.1 Add "Eat" to `NAV_ITEMS`, matching `/eat` and `/eat/*`, and make the mobile tab bar three columns

## 4. Listing default tab

- [ ] 4.1 In `whats-on/page.tsx`, use the Everything tier when no `tier` parameter is given and the week has no highlights; keep the canonical URL in step
- [ ] 4.2 Confirm `tier=all` in the address selects Everything, and add a test for the default-tier rule

## 5. Verify

- [ ] 5.1 `pnpm lint`, `pnpm build` and `pnpm test` pass
- [ ] 5.2 In a browser at 375px and 1280px: `/` in the current week shows listings and no zero count; search and each shortcut open the right list; `/eat/coffee` marks "Eat"; `/whats-on` opens on a tab with listings

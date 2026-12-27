## 1. Data

- [x] 1.1 Add `order`, `bestFor` and `evidence` to `Venue` and `topPick` to `FoodGuide`, with the fixed `BestFor` list
- [x] 1.2 Fill the new fields for all 22 venues from design.md, and rewrite each `why` so it does not open with "Several locals" or "Recommended"
- [x] 1.3 Set each guide's `topPick` to the one in design.md and reorder `venueSlugs` strongest first
- [x] 1.4 Tests: the top pick is the guide's first venue; venues are ordered by evidence; no two reasons share their first four words; every `bestFor` is in the list

## 2. Guide page

- [x] 2.1 Render the top pick as a full-width card with its label and reason above the grid
- [x] 2.2 Rework `VenueCard`: best-for label, "Order" line, evidence line with a text label and marker, "Mixed views" caveat in a warning style
- [x] 2.3 Keep the `ItemList` structured data in the new order

## 3. Guide cards

- [x] 3.1 Show "Top pick: <name>" on the `/eat` hub cards and the home page "Where to eat" cards

## 4. Docs

- [x] 4.1 Update `docs/food-guides.md`: choosing a top pick, the evidence scale, the best-for list, and rechecking "Order" lines each quarter

## 5. Verify

- [x] 5.1 `pnpm lint`, `pnpm build` and `pnpm test` pass
- [x] 5.2 In a browser at 375px and 1280px: each guide leads with one top pick; cards differ at a glance; no rating, price, hours or number ranking appears; `/eat` and the home page name each top pick

# Tasks

## 1. Season windows

- [ ] 1.1 Add `web/src/lib/seasons/seasons.ts` with `SCHOOL_HOLIDAYS` (Summer, `2026-12-19` to `2027-02-03`), `getSchoolHolidayWindow`, `getChristmasSeason`, `getListingWindow` and `isSeasonActive` as described in design.md; add Vitest tests named "Before the holidays start", "During the holidays", "After the summer holidays", "Window crosses the year" and "Christmas page in March" that check the exact window boundaries in Pacific/Auckland, and verify `pnpm --filter web test` passes
- [ ] 1.2 Add `isChristmasNewYearListing()` with the word list from design.md; add tests named "Matching titles" and "Word boundaries", plus a case where only a tag name matches, and verify they pass

## 2. Shared fetching

- [ ] 2.1 Move the sitemap's week-paging helper into `web/src/lib/api/activities.ts` as `getAllActivities(range, filters)`, splitting a range into Monday-to-Sunday weeks; switch `sitemap.ts` to use it; add a test that a 10-day range starting on a Thursday is requested as two week-bounded ranges, and verify `pnpm --filter web test` and `pnpm --filter web build` pass

## 3. Pages

- [ ] 3.1 Add `web/src/app/(public)/school-holidays/page.tsx` with metadata, canonical, hero, the day-grouped family listing and the empty and out-of-season states; verify locally that the page renders listings, and that with the date fixed in a unit test of the state selection it shows the out-of-season copy ("No family activities found", "After the summer holidays", "Metadata")
- [ ] 3.2 Add `web/src/app/(public)/christmas-new-year/page.tsx` in the same way, using the keyword filter; verify it renders locally, and that a seeded listing titled "Santa Parade" in the window appears while "Saturday Farmers Market" does not
- [ ] 3.3 Verify that stopping the local API makes both pages show the public error state rather than the empty state ("API unavailable")

## 4. Discovery

- [ ] 4.1 Add both URLs to `sitemap.ts`; verify `curl localhost:3000/sitemap.xml` lists them ("Sitemap")
- [ ] 4.2 Add seasonal links to `SiteFooter` using `isSeasonActive`; add a test of the footer link selection for 20 December 2026 and 15 March 2027 ("Footer during the season", "Footer out of season"), and verify it passes

## 5. Integration

- [ ] 5.1 Run `pnpm lint`, `pnpm build` and `pnpm test` from the repository root and verify all three pass

## Workflow follow-up

- After review, run `openspec archive add-seasonal-pages --yes`.
- After deploy, submit both URLs for indexing in Search Console, and use them as the landing links in the first community posts.

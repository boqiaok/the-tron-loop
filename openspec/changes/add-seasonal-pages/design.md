# Design

## Context

See proposal.md for the reasons. Relevant facts about the current code:

- `/learn-english` is a Server Component landing page with its own metadata
  and canonical, a hero section and an `OccurrenceList`. The new pages follow
  the same pattern.
- `getActivities(range, filters, { limit })` in `web/src/lib/api/activities.ts`
  calls the public API one page at a time. `sitemap.ts` has a private
  `getWeekActivities()` that pages through one week with a limit of 100,
  because the API classifies listing tiers by the week around `from`.
- `groupByDay()` and `OccurrenceList` already render day-grouped rows.
- Imports cover 21 days ahead (`import-window.ts`), so a 14-day listing
  window always lies within imported data.
- `(public)/error.tsx` renders the public error state when a server fetch
  throws, and `getActivities` throws on any non-2xx response.

## Goals / Non-Goals

**Goals:**

- Two indexable pages, live before 19 December 2026, built only from
  existing listings and API filters.

**Non-Goals:**

- A general CMS for seasons, editor-chosen seasonal picks, or structured
  data beyond what the activity detail pages already emit.

## Decisions

### Season windows in one pure module

`web/src/lib/seasons/seasons.ts` exports:

- `SCHOOL_HOLIDAYS`: a list of `{ name, firstDay, lastDay }` local dates.
  It currently holds one entry, Summer, from `2026-12-19` to `2027-02-03`.
  Term 4 2026 ends no later than Friday 18 December, and Term 1 2027 starts
  between 28 January and 3 February, according to the Ministry of
  Education's gazette notice. Using the latest start date keeps the page
  useful for every school.
- `getSchoolHolidayWindow(now)`: the current or next holiday period, or
  `null` when none is listed.
- `getChristmasSeason(now)`: 1 December to 2 January. On 1 or 2 January it
  returns the season that began the previous December. Otherwise it returns
  the season of the current year, so outside the season it always describes
  the next one.
- `getListingWindow(season, now)`: from the later of today's local midnight
  and the first day, for 14 days, ending at the end of the last day at the
  latest. It returns `null` when the season has not started within 14 days
  or has ended.
- `isSeasonActive(season, now)`, used by the footer.

All functions take `now` so tests can fix the date. They use `TZDate` in
`Pacific/Auckland`, as `week-range.ts` does.

Why holiday dates are data rather than a computed rule: New Zealand term
dates are gazetted and vary by year and by school. A list of dates is
honest and easy to extend.

Before the holidays, the page shows the first 14 holiday days instead of
nothing. People plan ahead, and an empty page would not be useful or rank
well.

### Fetching across weeks

Move `getWeekActivities()` from `sitemap.ts` into `lib/api/activities.ts` as
`getAllActivities(range, filters)`. It splits the range into
Monday-to-Sunday weeks with `getWeekRange` boundaries and pages through
each week at limit 100. The sitemap then uses the shared helper. The
listing tier logic stays correct because each request covers a single week.

- `/school-holidays` uses `categories: ["family"]`.
- `/christmas-new-year` uses no category filter and then filters the
  results with `isChristmasNewYearListing(activity)`.

### Keyword matching

`isChristmasNewYearListing()` checks the title and tag names, ignoring case
and matching whole words, against:

- christmas, xmas, santa, carol, carols, carolling, festive, nativity;
- new year, new year's, new years, nye, fireworks.

"Countdown" is excluded because it is also a supermarket name in New
Zealand. The function is pure and unit-tested, including the scenarios in
the spec.

Alternative considered: a new "christmas" tag maintained by editors. That
is more accurate but needs editing work every year, so it could be a later
change if keyword matching proves noisy.

### Page structure

Each page is a Server Component with `export const dynamic =
"force-dynamic"`, a static `metadata` (title, description,
`alternates.canonical`), a hero in the style of `/learn-english`, then one
of three states:

- the listing grouped by `groupByDay`;
- an empty message with a link to `/whats-on`;
- an out-of-season message with a link to `/whats-on`.

API errors are not caught, so `error.tsx` handles them.

Titles:

- "School holiday activities in Hamilton: summer 2026–27"
- "Christmas and New Year events in Hamilton"

### Sitemap and footer

- `sitemap.ts` always lists both URLs, with weekly `changeFrequency` and
  priority 0.8. Out-of-season pages still answer 200 and keep their search
  history from year to year.
- `SiteFooter` is a Server Component. It calls `isSeasonActive()` for each
  season at render time and adds the active seasons' links before "About".

## Risks / Trade-offs

- [Keyword matching misses events without seasonal words in their titles,
  or matches unrelated ones.] → The word list is small and tested. Review the
  page once a week during the season, and use an editor tag in a later
  change if needed.
- [Few listings are tagged "family", so the page is thin.] → The empty
  state links to `/whats-on`. Check the count after deploy; the inference
  rules in `infer-category.ts` can be tuned in a separate change.
- [The holiday dates need a new row each year.] → Documented in the module's
  comment. Outside the listed periods, the page answers honestly instead of
  breaking.
- [Each request makes 2–3 API calls.] → The public API cache serves repeated
  ranges from memory, as it does for the sitemap.

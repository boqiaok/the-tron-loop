# Proposal

## Why

From mid-December to early February, New Zealand has its school summer
holidays, Christmas and New Year. Searches and community-group posts about
"school holiday activities in Hamilton" and "Christmas events in Hamilton"
peak in exactly this period, which is also the run-up to the 2,000 monthly
active visitors target for 31 January 2027. whatson already has these
listings but no page that answers either question. The pages need to be live
by mid-December, so that they can be indexed and linked from social posts
before the peak.

## What Changes

- New public page `/school-holidays`. It lists family activities around
  Hamilton during the school holidays, grouped by day, from today, or from
  the first day of the holidays if they have not started, for up to 14 days.
  The 2026–27 summer holidays are listed: 19 December 2026 to 3 February
  2027.
- New public page `/christmas-new-year`. It lists activities whose title or
  tags match Christmas and New Year words (for example Christmas, Santa,
  carols, New Year's Eve, fireworks) between 1 December and 2 January, from
  today, for up to 14 days.
- Outside its season, each page still answers 200. It explains when the
  season runs and links to `/whats-on`, so links and search results never
  break.
- Both pages have their own title, description and canonical URL, and are
  added to `sitemap.xml`.
- While a season is running, the site footer links to its page.
- The sitemap's helper that pages through a week of activities moves into
  `web/src/lib/api/activities.ts`, so that the sitemap and the new pages
  share it.

Out of scope: other school holidays (April, July, September), new
categories or tags, new data sources, editor-curated seasonal picks, a
header navigation item, and any server or database change.

## Capabilities

### New Capabilities

- `seasonal-guides`: public landing pages that collect existing listings
  for a dated season (school holidays, Christmas and New Year), including
  their date windows, matching rules and out-of-season behaviour.

### Modified Capabilities

None.

## Impact

- Web only:
  - new routes `web/src/app/(public)/school-holidays/page.tsx` and
    `web/src/app/(public)/christmas-new-year/page.tsx`;
  - a season module `web/src/lib/seasons/`;
  - a shared paging helper in `web/src/lib/api/activities.ts`;
  - small edits to `sitemap.ts` and `site-footer.tsx`.
- Uses the existing public activities API with its existing `categories`
  filter. No API, database or dependency change.
- School holiday dates are data that must be extended when the Ministry of
  Education publishes the next dates.

# Visitor analytics

whatson counts anonymous visits and a few key actions with PostHog Cloud.
These numbers measure the GOALS.md metrics: monthly and weekly active
visitors, the weekly returning-visitor rate and acquisition channels.

## Where the data lives

- **Service**: PostHog Cloud, US region, free tier (1 million events a
  month). Open the project at https://us.posthog.com.
- **Client setup**: `web/src/instrumentation-client.ts`. The project token
  and the typed event list are in `web/src/lib/analytics/posthog.ts`. The
  token is public by design.
- **Proxy**: browsers send events to `/ph/*` on whson.com. The rewrites in
  `web/next.config.ts` forward them to PostHog, so fewer ad blockers drop
  them.
- **Cross-checks**:
  - Cloudflare Web Analytics, for page views without blockers or Do Not
    Track.
  - Google Search Console, for search impressions and clicks.

## What is and is not collected

Collected:

- An anonymous ID, kept in the browser's `localStorage`. No cookies.
- Page views on every navigation, with the URL, referrer and any `utm_*`
  query values.
- The custom events listed below.

Not collected:

- Clicks or text on the page. Autocapture, dead clicks and heat maps are
  off.
- Session recordings, surveys or performance metrics.
- Anything from `/admin` pages.
- Anything from browsers that send Do Not Track.
- Names, email addresses or any free text. Visitors are never identified.

PostHog drops known bots and crawlers.

## Events

| Event | When | Properties |
|---|---|---|
| `$pageview` | Every navigation on a public page | PostHog's own: URL, path, referrer, `utm_source`, `utm_medium`, `utm_campaign` |
| `venue_click` | A maps, source or website link on a food guide | `venue_slug`, `guide`, `link`: `map`, `source` or `website` |
| `outbound_click` | "View original listing" or "View listing" on an activity page | `activity_slug` |
| `calendar_added` | A `.ics` download | `activity_slug` |
| `share` | The Share button | `path` |

Add or change an event in `AnalyticsEvents` in
`web/src/lib/analytics/posthog.ts`, then update this table.

## Reading the GOALS metrics

Open the **Growth** dashboard in PostHog
(https://us.posthog.com/project/796696/dashboard/2523148). Every insight on
it except the last counts only events with `$geoip_country_code = NZ`. In
December 2026 almost all raw traffic came from crawlers that PostHog's bot
filter did not catch: desktop Chrome from China, Singapore, Hong Kong,
Mexico and the United States, opening one activity page directly. Without
this filter MAU reads about fifty times too high.

| Insight | What it shows |
|---|---|
| MAU: monthly active visitors | `Pageview`, measured as **Monthly active users** (rolling 30 days) per day. This is the number for the 2,000 MAU target. |
| WAU: weekly active visitors | `Pageview`, measured as **Weekly active users** (rolling 7 days) per day. |
| Weekly returning rate | Recurring **Retention**, `Pageview` to `Pageview`, by week. The "Week 1" column is the share of a week's visitors who came back the next week. |
| Visitors by UTM source | Unique visitors per week, broken down by `utm_source`. |
| Visitors by referring domain | Unique visitors per week, broken down by `$referring_domain`. |
| Key actions | Unique visitors per week for each custom event. Divide by WAU to get the share of visitors who did each action. |
| Traffic check: all visitors by country | Unfiltered unique visitors per week by country. Watch it to see whether crawler traffic changes or real visitors arrive from outside New Zealand. |

Tag every community post link so it shows under UTM source, for example
`?utm_source=facebook&utm_medium=social&utm_campaign=2026-12-14`.

## Known biases

- **Inflates visitors, deflates returns**: clearing browser data, using
  several devices, and in-app browsers (Facebook, Instagram) that keep
  separate storage all create a new anonymous ID. So MAU reads high and
  returning rates read low. Trends remain comparable week to week.
- **Undercounts**: the Growth dashboard leaves out visitors outside New
  Zealand. Ad blockers that still block `/ph`, and browsers with Do Not
  Track, are not counted at all. Compare page views with Cloudflare Web
  Analytics to estimate the gap.

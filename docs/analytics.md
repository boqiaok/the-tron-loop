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
- Text typed into the planner, names or email addresses. Visitors are never
  identified.

PostHog drops known bots and crawlers.

## Events

| Event | When | Properties |
|---|---|---|
| `$pageview` | Every navigation on a public page | PostHog's own: URL, path, referrer, `utm_source`, `utm_medium`, `utm_campaign` |
| `venue_click` | A maps, source or website link on a food guide | `venue_slug`, `guide`, `link`: `map`, `source` or `website` |
| `outbound_click` | "View original listing" or "View listing" on an activity page | `activity_slug` |
| `calendar_added` | A `.ics` download | `source`: `activity` (with `activity_slug`) or `plan` |
| `share` | The Share button | `path` |
| `planner_submitted` | A planner request is sent | none |
| `plan_built` | A day plan is returned. A plan restored after visiting an activity page is not counted again. | `stops` |

Add or change an event in `AnalyticsEvents` in
`web/src/lib/analytics/posthog.ts`, then update this table.

## Reading the GOALS metrics

Create these insights once in PostHog, under **Product analytics → New
insight**, and save them to a dashboard named "Growth".

- **MAU (monthly active visitors)**:
  1. Create a **Trends** insight.
  2. Set the event to `Pageview` and the measure to **Unique users**.
  3. Set the interval to **Month**, or use the **Rolling 30 days**
     aggregation if it is offered.
  4. This is the number for the 2,000 MAU target.
- **WAU (weekly active visitors)**: the same insight with the interval set
  to **Week**.
- **Weekly returning rate**:
  1. Create a **Retention** insight.
  2. Set both the start event and the return event to `Pageview`, and the
     period to **Week**.
  3. The "Week 1" column is the share of a week's visitors who came back
     the next week.
- **Channels**:
  1. Open **Web analytics** and break traffic down by **UTM source** and by
     **Referring domain**.
  2. Tag every community post link, for example
     `?utm_source=facebook&utm_medium=social&utm_campaign=2026-12-14`.
- **Key actions**:
  1. Create a **Trends** insight with the custom events above, measured as
     **Unique users** per week.
  2. Divide by WAU to get the share of visitors who did each action.

## Known biases

- **Inflates visitors, deflates returns**: clearing browser data, using
  several devices, and in-app browsers (Facebook, Instagram) that keep
  separate storage all create a new anonymous ID. So MAU reads high and
  returning rates read low. Trends remain comparable week to week.
- **Undercounts**: ad blockers that still block `/ph`, and browsers with Do
  Not Track, are not counted. Compare page views with Cloudflare Web
  Analytics to estimate the gap.

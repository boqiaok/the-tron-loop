# Design

## Context

See proposal.md for the reasons. Relevant facts:

- `web` runs Next.js 16 (App Router). Caddy sends `/api/*` to the server and
  everything else to `web`, so a Next.js rewrite under another path reaches
  `web`.
- `web` has no middleware, no `instrumentation-client.ts` and no CSP header.
- Agents may not edit `Dockerfile`, `docker-compose*.yml` or `.github/`, so
  a new `NEXT_PUBLIC_*` build variable cannot be added to the deploy. The
  PostHog project token is public by design (it ships to every browser), so
  it is a constant in the code.
- Cloudflare Web Analytics and Google Search Console are already enabled and
  stay as they are.

## Goals / Non-Goals

**Goals:**

- Measure MAU, WAU, the weekly returning rate, channels and five key actions
  with a hosted, free, open-source tool, and with the least code.

**Non-Goals:**

- Session replay, autocapture, heat maps, surveys and feature flags. They
  are off, to keep events clean, keep free text out and stay well inside the
  free tier.
- A whatson admin page for metrics. PostHog's own dashboards serve that
  purpose.

## Decisions

### PostHog Cloud (US) rather than self-built, Umami or GA4

- **Self-built:** a table, an endpoint, batching and SQL. That rebuilds what
  PostHog offers for free.
- **Umami Cloud:** lighter, but its retention reporting is weaker, and
  retention is a GOALS metric.
- **GA4:** depends on cookies and hides small numbers.

PostHog has retention, trends with unique users, UTM breakdowns and a free
tier of 1 million events a month. The expected volume at 2,000 MAU is about
20,000 to 50,000 events a month.

### Initialise in `instrumentation-client.ts`

PostHog's Next.js guide initialises the client in
`web/src/instrumentation-client.ts`, which Next.js runs once in the browser
before hydration. No provider component or layout change is needed.

```ts
posthog.init(POSTHOG_PROJECT_TOKEN, {
  api_host: "/ph",
  ui_host: "https://us.posthog.com",
  defaults: "2026-08-30",          // includes capture_pageview: "history_change"
  persistence: "localStorage",     // no cookies
  person_profiles: "always",       // reliable unique-user and retention counts
  respect_dnt: true,
  autocapture: false,              // no element text, no noisy events
  capture_dead_clicks: false,      // remote config would otherwise enable these,
  capture_heatmaps: false,         // and they record clicked elements
  capture_performance: false,
  disable_session_recording: true,
  disable_surveys: true,
  before_send: dropAdminEvents,    // returns null under /admin
});
```

`POSTHOG_PROJECT_TOKEN` lives in `web/src/lib/analytics/posthog.ts`, next
to `dropAdminEvents` and a typed `capture(name, properties)` wrapper. The
wrapper only accepts the five event names and their documented properties,
so free text cannot be sent by mistake. Known bots are filtered by PostHog
by default.

`person_profiles: "always"` was chosen over the default
`"identified_only"`. The site never calls `identify()`, and per-person
counts (unique users, retention) need person profiles. The cost is inside
the free tier at this volume.

### First-party proxy under `/ph`

These rewrites go in `next.config.ts`, in this order, as in PostHog's US
proxy guide:

- `/ph/static/:path*` → `https://us-assets.i.posthog.com/static/:path*`
- `/ph/array/:path*` → `https://us-assets.i.posthog.com/array/:path*`
- `/ph/:path*` → `https://us.i.posthog.com/:path*`

The guide also sets `skipTrailingSlashRedirect: true`, so that `/ph/e/` is
not redirected. The path avoids words such as "analytics" that blockers
match. With `localStorage` persistence, no cookies are forwarded.

### Event names and properties

| Event | Where | Properties |
|---|---|---|
| `outbound_click` | `ListedBy` link and mobile "View listing" in `activity-detail.tsx` | `activity_slug` |
| `calendar_added` | `CalendarButton`; plan export in `discovery-workspace.tsx` | `source`: `activity` or `plan`; `activity_slug` for activity |
| `share` | `ShareButton` | `path` |
| `planner_submitted` | `discovery-workspace.tsx` when a request is sent | none |
| `plan_built` | after a successful `buildItinerary` | `stops`: number |

Page views (`$pageview`) are automatic.

### Documentation

`docs/analytics.md` covers:

- **Where the data lives:** PostHog US project "whatson", and who has
  access.
- **The events and properties** from the table above.
- **How to read the GOALS metrics:**
  - MAU: a Trends insight, "Unique users" of `$pageview`, rolling 30 days.
  - WAU: the same insight, weekly.
  - Weekly returning rate: a Retention insight, `$pageview` to `$pageview`,
    weekly.
  - Channels: the Web analytics dashboard, broken down by UTM source.
- **Known biases:** cleared storage, several devices, in-app browsers,
  ad blockers and Do Not Track.
- **Cross-checks:** Cloudflare Web Analytics for page views, and Search
  Console for search traffic.

## Risks / Trade-offs

- [Visitors who clear storage or use several devices are counted again, so
  MAU is inflated and retention deflated.] → Documented; trends still hold.
- [Ad blockers and Do Not Track hide some visitors.] → The proxy reduces
  blocking. Compare with Cloudflare page views.
- [`posthog-js` adds client JavaScript.] → It loads after hydration, and
  autocapture, recordings and surveys are off.
- [Vendor dependence.] → Data can be exported, and PostHog is open source
  and self-hostable if that is ever needed.

## Migration Plan

Deploy as usual. Rollback is a revert of the PR; there is no data or schema
to undo.

# Proposal

## Why

whatson has no analytics at all, so the top goal in GOALS.md (weekly unique
visitors and the weekly returning-visitor rate) cannot be measured, and the
2,000 monthly active visitors target for 31 January 2027 cannot be tracked.
Cloudflare Web Analytics shows page views and referrers but not unique or
returning visitors, and it has no custom events. We need first-party,
cookie-free counting of visitors and key actions now, so that two weeks of
baseline exist before the growth work lands.

## What Changes

- Public pages send anonymous events to a new endpoint
  `POST /api/v1/events`. Each visitor gets a random ID kept in the
  browser's `localStorage`. No cookie, IP address or user agent is stored.
- Tracked events: `page_view`, `outbound_click` (to the organiser's
  listing), `calendar_added` (a `.ics` download from a detail page or a
  plan), `share` and `plan_built`.
- A page view records the path, the referring host, and the `utm_source`,
  `utm_medium` and `utm_campaign` query values when present, so we can
  compare acquisition channels.
- The server holds events in memory and writes them to PostgreSQL in
  batches, at most every 15 minutes, when 500 events are waiting, and on
  shutdown, so tracking does not keep the Neon database awake.
- The server drops events from known bots and crawlers. Browsers that send
  Do Not Track or Global Privacy Control send no events. Admin pages are
  not tracked.
- **New database table** `visitor_events`, created by a new TypeORM
  migration, which needs human approval.
- `docs/analytics.md` defines MAU, WAU and the returning-visitor rates, with
  SQL for each, and lists the one-time Cloudflare Web Analytics and Google
  Search Console setup steps.
- The About page gains a short privacy note about the anonymous statistics.

Out of scope: an admin dashboard (the documented SQL is enough until the
next change), any third-party analytics service or cookie, session replay,
heat maps, and real-time reporting.

## Capabilities

### New Capabilities

- `visitor-analytics`: anonymous first-party counting of visitors and key
  actions on the public site, including what is collected, what is never
  collected, and when events are dropped or written.

### Modified Capabilities

None.

## Impact

- Server: a new `analytics` module (entity, DTO, controller, buffered
  writer service) and one migration that adds the `visitor_events` table.
- Web: a page-view tracker in the public layout, a small `track()`
  helper, and calls at the share, calendar, organiser link and plan build
  points; a privacy sentence on `/about`.
- Database: one append-only table, with indexes on `occurred_at` and
  `(visitor_id, occurred_at)`.
- No new dependencies, services or environment variables.
- **Needs human approval**: database migration.

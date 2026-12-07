# Design

## Context

See proposal.md for the reasons. Constraints that shape the approach:

- Production uses Neon PostgreSQL, which suspends after five idle minutes
  (`docs/deployment.md`, Monitoring). Writing a row per page view would keep
  it running whenever anyone is on the site.
- The API runs as one NestJS process on a 1 GB server, behind Cloudflare and
  Caddy, on the same origin as the website (`/api/*`). Local development
  calls the API cross-origin, and CORS already allows `WEB_ORIGIN`.
- The global `ValidationPipe` uses `whitelist` and `forbidNonWhitelisted`,
  and a global throttler allows 120 requests per minute per client.
- `PublicCacheSubscriber` clears the public response cache only for listed
  public entities, so a new entity does not affect it.
- Public pages are rendered under `web/src/app/(public)/layout.tsx`. Admin
  pages use a separate layout.

## Goals / Non-Goals

**Goals:**

- Measure MAU, WAU, returning visitors, key actions and acquisition channels
  with the fewest moving parts.
- Write to the database a few times an hour at most, and only while there is
  traffic.

**Non-Goals:**

- An admin page or API for reading metrics. That is a separate change; until
  then, run the documented SQL in the Neon console.
- Exact counts. Losing a few minutes of events in a crash is acceptable.

## Decisions

### Own events table rather than a third-party service

Cloudflare Web Analytics cannot count unique or returning visitors or custom
events. GA4, Zaraz, PostHog and Umami Cloud are new external services that
need Asher's approval, and most need a cookie banner. A single table in the
existing database needs no new service and keeps the data with us.
Cloudflare Web Analytics is still turned on, in the dashboard, as a cross
check for page views. That is a manual step, documented, with no code.

### Anonymous ID in `localStorage`, no cookie

A random UUID per browser is enough to count distinct visitors and returns.
`localStorage` is never sent with requests, so no cookie consent is needed.
If storage throws, a UUID held in memory for the page load is used instead,
so the site keeps working. This overcounts visitors slightly, which is
accepted.

### Batched writes in the API process

`AnalyticsService` appends accepted events to an array and runs one
multi-row insert when any of these happens:

- a 15-minute interval timer fires and events are waiting;
- 500 events are waiting;
- `onApplicationShutdown` runs (`enableShutdownHooks()` is already on).

If the insert fails, the events go back to the front of the array. The
array is capped at 5,000 events; beyond that, new events are dropped and a
warning is logged at most once a minute. The timer is `unref()`ed so it
never keeps the process alive.

Alternatives considered:

- Writing on every request keeps Neon awake.
- An external queue or Redis is forbidden infrastructure.

The cost is that a crash loses at most 15 minutes of events.

### Server receive time, not client time

`occurred_at` is set when the server accepts the event, so wrong device
clocks cannot distort weeks and months.

### Event names as `varchar` with a CHECK constraint

The five names are a TypeScript enum, validated by the DTO with `@IsIn`, and
enforced by a CHECK constraint in the database. Adding a name later needs a
migration that replaces the constraint, which is acceptable for a deliberate
change.

### Table shape

`visitor_events` columns:

| Column | Type | Notes |
|---|---|---|
| `id` | `bigint GENERATED ALWAYS AS IDENTITY` | Primary key. The table is append-only and grows, so a `bigint` is cheaper than a UUID. |
| `visitor_id` | `uuid NOT NULL` | |
| `name` | `varchar(32) NOT NULL` | CHECK: one of the five names. |
| `path` | `varchar(512) NOT NULL` | CHECK: `path LIKE '/%'`. |
| `referrer_host` | `varchar(253) NULL` | |
| `utm_source` | `varchar(100) NULL` | |
| `utm_medium` | `varchar(100) NULL` | |
| `utm_campaign` | `varchar(100) NULL` | |
| `activity_slug` | `varchar(200) NULL` | |
| `occurred_at` | `timestamptz NOT NULL DEFAULT now()` | |

Indexes:

- `IDX_visitor_events_occurred_at` on `(occurred_at)`;
- `IDX_visitor_events_visitor_occurred` on `(visitor_id, occurred_at)`, for
  the returning-rate queries.

There is no retention job yet; volume is small. That can be a later change.

### Bot filtering on the server

Crawlers that run JavaScript, such as Googlebot, would otherwise send
events. The controller reads the `User-Agent` header and drops the event
(still answering 204) when it matches
`/bot|crawl|spider|slurp|headless|lighthouse|preview/i`. The pure match
function is unit-tested. The header is never stored.

### Client sending

`web/src/lib/analytics/track.ts` exports these functions:

- `track(name, extra?)`. It does nothing on the server, and nothing when
  `navigator.doNotTrack === "1"` or `navigator.globalPrivacyControl` is
  true.
- `readAttribution(url, referrer, ownHost)`, which returns the path, the
  referrer host and the UTM values. It is pure and unit-tested.

Events are sent with `fetch(API_BASE_URL + "/events", { method: "POST",
keepalive: true, body: JSON })`. `keepalive` lets an `outbound_click` finish
while the page unloads, and plain `fetch` works cross-origin in development,
whereas `sendBeacon` with JSON does not.

`PageViewTracker` is a client component mounted in the public layout. It
watches `usePathname()` and sends one `page_view` per pathname change, so
admin pages are excluded because they use another layout. It reads
`window.location.search` inside the effect, so the layout does not need a
Suspense boundary for `useSearchParams`.

The call sites are:

- `outbound_click`: the "View listing" link in the mobile bar and the
  `ListedBy` organiser link in `activity-detail.tsx`;
- `calendar_added`: `CalendarButton`, and the plan export in
  `discovery-workspace.tsx`;
- `share`: `ShareButton`;
- `plan_built`: after a successful `buildItinerary` in
  `discovery-workspace.tsx`.

### Metric definitions (`docs/analytics.md`)

- **MAU**: distinct `visitor_id` with any event in the last 30 days.
- **WAU**: distinct `visitor_id` in a Monday-to-Sunday week, Pacific/Auckland.
- **Week-on-week returning rate**: visitors active this week who were also
  active last week, divided by last week's WAU.
- **28-day returning rate**: visitors active this week who had an event 8 to
  35 days earlier, divided by this week's WAU.

Both returning rates are documented because the two plans disagreed on the
definition, and they cost nothing extra to compute.

## Risks / Trade-offs

- [Cleared storage, several devices, and in-app browsers that isolate
  storage inflate MAU and deflate returning rates.] → Document the bias, and
  compare page views with Cloudflare Web Analytics.
- [A crash loses up to 15 minutes of events.] → Accepted. Shutdown flushes
  on deploys.
- [Throttling by IP behind Cloudflare may group many visitors under one
  address.] → The limit is 120 per minute and one visitor sends a few events
  a minute. If 429 errors appear, revisit in a later change.
- [Ad blockers may block `/api/v1/events`.] → Accepted undercount. The path
  avoids words such as "analytics" or "track", which blockers often match.

## Migration Plan

1. Generate the migration with `pnpm migration:generate`, then inspect it:
   one table, two CHECK constraints, two indexes and nothing else.
2. On a disposable local database, run `pnpm migration:run`, then
   `pnpm migration:revert`, then `pnpm migration:run` again.
3. The deploy runs the migration as for previous changes. Rollback is
   `migration:revert`, which drops the table, and only analytics data is
   lost.

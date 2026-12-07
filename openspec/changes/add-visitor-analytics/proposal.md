# Proposal

## Why

whatson has no product analytics, so the top goal in GOALS.md (weekly unique
visitors and the weekly returning-visitor rate) and the target of 2,000
monthly active visitors by 31 January 2027 cannot be measured. Cloudflare Web
Analytics and Google Search Console are already enabled, but they cannot
count unique or returning visitors, or record actions such as a calendar
download. PostHog Cloud does this on its free tier (1 million events a
month), so we do not build our own.

Asher chose PostHog Cloud, US region, on 2026-12-07. That approves this new
external service under GOALS.md "Ask Asher first".

## What Changes

- Add the `posthog-js` package to `web` and initialise it once for the
  browser. It runs without cookies (`localStorage` persistence), honours Do
  Not Track, filters known bots, and sends nothing from `/admin` pages.
- Page views are captured automatically on every navigation, including
  client-side ones. PostHog records the referrer and the UTM parameters, so
  channels can be compared.
- Five key actions are captured as custom events: `outbound_click` (opening
  the organiser's listing), `calendar_added`, `share`, `plan_built` and
  `planner_submitted`. Events about an activity carry its slug.
- PostHog traffic goes through a first-party path, `/ph/*`, using Next.js
  rewrites, so ad blockers drop less of it.
- The About page gains a short note about the anonymous statistics.
- `docs/analytics.md` records where the data lives, the event names, how to
  read MAU, WAU and the returning rate in PostHog, and the known biases.

Out of scope: session replay, heat maps, surveys, feature flags, server-side
events, `identify()` calls, and any database or API change.

## Capabilities

### New Capabilities

- `visitor-analytics`: anonymous counting of visitors and key actions on
  the public site: what is sent, what is never sent, and when nothing is
  sent.

### Modified Capabilities

None.

## Impact

- Web: new dependency `posthog-js`; `web/src/instrumentation-client.ts`;
  `web/src/lib/analytics/`; rewrites in `web/next.config.ts`; calls to
  `capture` at five places; a privacy sentence on `/about`.
- New external service: PostHog Cloud (US), free tier. The project token is
  public by design and is kept as a constant in the code, so no deployment
  configuration changes.
- No server, database, migration or infrastructure change.

# Proposal

## Why

GOALS.md puts "get more people using whatson" first. The home page spends its
most valuable space on a natural-language day planner that asks a visitor to
think of a request and type it before they see a single event. In the three
weeks since analytics went live (December 2026), the PostHog Growth dashboard
shows 6 monthly visitors from New Zealand and zero `planner_submitted` or
`plan_built` events. The planner is also the largest feature in the codebase
(about 6,000 lines across web and server) and the only public feature that
depends on Gemini at request time.

A visitor who arrives from a search result or a community post wants to know
what is on this weekend. The home page should answer that at once.

## What Changes

- **BREAKING** Remove the day planner: the prompt on the home page, the
  `/plan` page, the "Add to my plan" buttons on activity pages, and the
  `POST /api/v1/discovery/parse` and `POST /api/v1/discovery/recommendations`
  endpoints. `/plan` returns 404. No redirect is added.
- The home page opens with the headline and goes straight to the listings it
  already has: the editors' weekly picks when a guide is published, otherwise
  the weekend's highlights. "Browse the week" stays below.
- The header's first destination is renamed from "Plan" to "This week". The
  About page's "Plan my day" button and its sentence about the planner go.
- **BREAKING** Remove the `planner_submitted` and `plan_built` analytics
  events. `calendar_added` loses its `source` property, because a calendar
  file can now only come from an activity page.
- Gemini stays, for drafting listing blurbs during ingestion only. Its quota
  counter loses the request-parsing and relevance-ranking budgets.

Removing a feature is on the GOALS.md "Ask Asher first" list. Merging this
proposal is that approval.

## Capabilities

### New Capabilities

- `home-page`: what a visitor sees and can do on `/` and in the site
  navigation.

### Modified Capabilities

- `visitor-analytics`: the two requirements that name planner events are replaced: the
  action list drops the planner events, the calendar event drops `source`,
  and the privacy rule no longer names planner text.

## Impact

- **Web, deleted**: `app/(public)/plan/`, `components/discovery/`,
  `components/home/planner-prompt.tsx`, `lib/discovery/`,
  `lib/api/discovery.ts`, `types/discovery.ts`.
- **Web, edited**: `components/home/home-page.tsx`,
  `components/home/weekend-picks.tsx` (comment only),
  `components/layout/site-header.tsx`,
  `components/activity-detail/activity-detail.tsx` and `detail-actions.tsx`,
  `app/(public)/about/page.tsx`, `lib/analytics/posthog.ts` and its test.
- **Server, deleted**: `modules/discovery/`,
  `test/discovery-parse.e2e-spec.ts`, the two discovery cases in
  `test/app.e2e-spec.ts`.
- **Server, edited**: `app.module.ts`, `modules/gemini/gemini-quota.service.ts`
  and its spec, `modules/ingestion/activity-blurbs.service.ts`.
- **Docs**: delete `docs/discovery-demo.md`; update the event table in
  `docs/analytics.md`.
- **Database**: none. The planner has no tables, so there is no migration.
- **Size**: the diff is almost all deletions. Added and changed lines stay
  well under the 400-line limit.
- **PostHog**: the "Key actions" insight on the Growth dashboard lists the two
  removed events. Asher removes them from the insight after deploy.

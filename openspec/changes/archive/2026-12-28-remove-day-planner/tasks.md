# Tasks

## 1. Remove the planner from the server

- [x] 1.1 Delete `server/src/modules/discovery/` and remove `DiscoveryModule` from `server/src/app.module.ts`; verify `grep -ri discovery server/src --include=*.ts` only matches seed and adapter text about garden "discovery" activities
- [x] 1.2 Delete `server/test/discovery-parse.e2e-spec.ts` and the two discovery cases in `server/test/app.e2e-spec.ts`; add one e2e case that `POST /api/v1/discovery/recommendations` returns 404; verify `pnpm --filter server test:e2e` passes (or the project's e2e command)
- [x] 1.3 Remove the purpose parameter and the `RELEVANCE_SHARE` and `BLURB_SHARE` constants from `GeminiQuotaService`, so every request counts against `GEMINI_DAILY_REQUEST_LIMIT`; update `activity-blurbs.service.ts` and both specs; verify the quota spec covers "allows requests up to the limit, refuses after it, resets on a new Pacific day"
- [x] 1.4 Delete `docs/discovery-demo.md`; verify no file in `docs/` or `README` links to it

## 2. Remove the planner from the web app

- [x] 2.1 Delete `web/src/app/(public)/plan/`, `web/src/components/discovery/`, `web/src/components/home/planner-prompt.tsx`, `web/src/lib/discovery/`, `web/src/lib/api/discovery.ts` and `web/src/types/discovery.ts`; verify `grep -rn "discovery\|planner" web/src` returns nothing
- [x] 2.2 Remove `AddToPlanButton`, `PlanSeed` and the `canPlan` logic from `activity-detail.tsx` and `detail-actions.tsx`, keeping the organiser link, calendar and share actions laid out without a gap; verify an activity page in the browser at mobile and desktop widths
- [x] 2.3 In `lib/analytics/posthog.ts` remove `planner_submitted` and `plan_built` and change `calendar_added` to `{ activity_slug: string }`; update the capture call in `detail-actions.tsx` and rewrite the typed-event test in `posthog.test.ts` around `share` accepting only `path`; verify `pnpm --filter web test` passes
- [x] 2.4 Update the event table and the "Not collected" list in `docs/analytics.md` to match; verify the table lists exactly `$pageview`, `outbound_click`, `calendar_added` and `share`

## 3. Make the home page lead with listings

- [x] 3.1 In `home-page.tsx` remove `PlannerPrompt` and the "No account needed" line so the picks section follows the headline; fix the stale comment in `weekend-picks.tsx`; verify in the browser that `/` shows listings first and contains no text field, with and without a published guide
- [x] 3.2 In `site-header.tsx` rename "Plan" to "This week" and match it on `/` only; verify the desktop pills and the mobile tab bar mark the right item on `/`, `/whats-on` and an activity page
- [x] 3.3 In `about/page.tsx` replace the "Plan my day" button with a link to `/` labelled "See this week" and drop the planner clause from the analytics paragraph; verify the page in the browser

## 4. Integration checks

- [x] 4.1 Verify `/plan` returns 404 from the running web app
- [x] 4.2 Verify `pnpm lint`, `pnpm build` and `pnpm test` all pass from the repository root

## Workflow follow-up

- Asher removes `planner_submitted` and `plan_built` from the "Key actions" insight on the PostHog Growth dashboard after deploy.
- Run `openspec archive remove-day-planner --yes` once the checks pass, then open the pull request.

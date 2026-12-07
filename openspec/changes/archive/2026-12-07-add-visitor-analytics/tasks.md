# Tasks

## 1. PostHog client

- [x] 1.1 Run `pnpm --filter web add posthog-js` and verify `web/package.json` lists it with an exact or caret version from the npm registry
- [x] 1.2 Add `web/src/lib/analytics/posthog.ts` with `POSTHOG_PROJECT_TOKEN` (the real `phc_` token Asher provides in the PR; do not commit a placeholder), `dropAdminEvents` and the typed `capture()` wrapper for the five events in design.md; add Vitest tests named "Admin page" (an event under `/admin/review` is dropped, and one under `/whats-on` is kept) and "Planner text is not sent" (the wrapper's `planner_submitted` type has no text property, checked with a type-level test or `@ts-expect-error`), and verify `pnpm --filter web test` passes
- [x] 1.3 Add `web/src/instrumentation-client.ts` calling `posthog.init` with exactly the options in design.md, and add the three `/ph` rewrites and `skipTrailingSlashRedirect: true` to `web/next.config.ts`; verify `pnpm --filter web build` passes

## 2. Key actions

- [x] 2.1 Call `capture("outbound_click", { activity_slug })` on both organiser links in `activity-detail.tsx`, and `capture("calendar_added", { source: "activity", activity_slug })` in `CalendarButton` and `capture("share", { path })` in `ShareButton` in `detail-actions.tsx`; verify in the browser network panel that each action sends one `/ph/e` or `/ph/i` request carrying the event name ("Organiser link")
- [x] 2.2 In `discovery-workspace.tsx`, call `capture("planner_submitted")` when a request is sent, `capture("plan_built", { stops })` after a successful `buildItinerary`, and `capture("calendar_added", { source: "plan" })` after the plan export; verify with the network panel that a failed build (API stopped) sends no `plan_built` ("Calendar download from a plan", "Plan build fails")

## 3. Privacy and documentation

- [x] 3.1 Add one or two sentences to `/about`: whatson counts anonymous visits with PostHog, sets no cookies, does not track admin pages and honours Do Not Track; verify the page renders
- [ ] 3.2 Write `docs/analytics.md` as described in design.md; verify each "how to read" step against the live PostHog project ("Reading MAU")

## 4. Integration

- [x] 4.1 In a local production build (`pnpm --filter web build && pnpm --filter web start`), verify that browsing `/` then `/whats-on?utm_source=test` sends two page views with the second carrying `utm_source=test` in the PostHog Activity view, that no `ph_` cookie is set, that `/admin/review` sends nothing, and that with `/ph/*` blocked in devtools every page still works ("No analytics cookie", "Client-side navigation", "Page view from a social post", "Analytics blocked")
- [x] 4.2 Verify that with Do Not Track enabled in the browser no `/ph/*` request is sent ("Do Not Track")
- [x] 4.3 Run `pnpm lint`, `pnpm build` and `pnpm test` from the repository root and verify all three pass

## Workflow follow-up

- State in the PR description that this adds the external service PostHog Cloud (US), approved by Asher on 2026-12-07, and no migration.
- After review, run `openspec archive add-visitor-analytics --yes`.
- After deploy, Asher creates the MAU, WAU and retention insights on a PostHog dashboard by following `docs/analytics.md`.

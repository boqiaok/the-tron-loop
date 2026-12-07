# Tasks

## 1. Storage

- [ ] 1.1 Add `server/src/modules/analytics/visitor-event-name.enum.ts` with the five event names, and `entities/visitor-event.entity.ts` mapping the `visitor_events` table described in design.md, including both CHECK constraints and both indexes; verify `pnpm --filter server build` passes
- [ ] 1.2 Generate the migration with `pnpm migration:generate src/database/migrations/AddVisitorEvents`, inspect it so that it contains only the table, constraints and indexes, then on a disposable local database run `pnpm migration:run`, `pnpm migration:revert` and `pnpm migration:run`, and verify each succeeds

## 2. Event endpoint

- [ ] 2.1 Add `dto/create-visitor-event.dto.ts`: `visitorId` (`@IsUUID`), `name` (`@IsIn`), `path` (starts with `/`, at most 512 characters), and optional `referrerHost` (253), `utmSource`, `utmMedium`, `utmCampaign` (100 each) and `activitySlug` (200), each with Swagger decorators; add tests named after the spec scenarios "Valid event", "Unknown event name", "Empty body" and "Unknown field" that run `class-validator` against the DTO, and verify they pass
- [ ] 2.2 Add `is-bot-user-agent.ts` with the pattern from design.md and a test named "Search engine crawler" covering Googlebot, Bingbot, HeadlessChrome and a normal Chrome or Safari user agent; verify it passes
- [ ] 2.3 Add `AnalyticsService` with the in-memory batch described in design.md: 15-minute `unref()` timer, flush at 500, cap at 5,000 with a warning at most once per minute, re-queue on failure, flush in `onApplicationShutdown`; add tests named "Batch size reached", "No events waiting", "Graceful shutdown", "Database write fails" and "Buffer full" using a mocked repository and Jest fake timers, and verify they pass
- [ ] 2.4 Add `AnalyticsController` at `POST /events`, returning 204 with an empty body, dropping bot user agents and passing other events to the service; register `AnalyticsModule` in `app.module.ts`; verify `/api/docs` lists the endpoint and that `curl -i -X POST localhost:3001/api/v1/events -H 'content-type: application/json' -d '{}'` returns 400

## 3. Web tracking

- [ ] 3.1 Add `web/src/lib/analytics/track.ts` with `getVisitorId()` (a `localStorage` key `whatson.visitor`, with an in-memory fallback when storage throws), `readAttribution()`, an opt-out check and `track()`; add Vitest tests named "First visit creates an identifier", "Later visits reuse the identifier", "Storage is unavailable", "Page view from a social post" and "Global Privacy Control", and verify `pnpm --filter web test` passes
- [ ] 3.2 Add the `PageViewTracker` client component and mount it in `web/src/app/(public)/layout.tsx`; verify in the browser that moving from `/` to `/whats-on` sends two `page_view` requests and opening `/admin/review` sends none ("Client-side navigation", "Admin pages are not tracked")
- [ ] 3.3 Call `track()` at the organiser links in `activity-detail.tsx`, in `CalendarButton` and `ShareButton` in `detail-actions.tsx`, and in `discovery-workspace.tsx` after a successful `buildItinerary` and after the plan calendar export; verify in the browser network panel that each action sends one request with the expected name and slug, and that a failed plan build sends no `plan_built` ("Organiser link", "Calendar download from a plan", "Plan build fails")

## 4. Documentation and privacy

- [ ] 4.1 Write `docs/analytics.md`: what is and is not collected, the MAU, WAU, week-on-week and 28-day returning-rate definitions with SQL, events by name per week, visitors per `utm_source` and per referrer host, the known biases, and the one-time setup (Cloudflare Web Analytics, Search Console verification by a DNS TXT record and sitemap submission); verify every query runs against the local database after a few events have been sent ("Monthly active visitors")
- [ ] 4.2 Add one or two sentences to `/about` saying that whatson counts anonymous visits without cookies, does not store IP addresses and honours Do Not Track; verify the page renders

## 5. Integration

- [ ] 5.1 Run `pnpm lint`, `pnpm build` and `pnpm test` from the repository root and verify all three pass
- [ ] 5.2 With the local stack running, browse four pages, stop the server with Ctrl+C, and verify the rows are in `visitor_events` with no IP address or user agent stored ("Stored columns")

## Workflow follow-up

- State in the PR description that the change adds a migration (`visitor_events`).
- After review, run `openspec archive add-visitor-analytics --yes`.
- After deploy, Asher enables Cloudflare Web Analytics and verifies Search Console as listed in `docs/analytics.md`.

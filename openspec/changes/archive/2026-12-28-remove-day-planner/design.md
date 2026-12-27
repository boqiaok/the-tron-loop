# Design

## Context

See proposal.md for the motivation. The planner is self-contained:

- The server's `discovery` module reads activities through TypeORM
  repositories and owns no tables, so nothing in the database changes.
- No other server module imports from `discovery`. It imports
  `GeminiQuotaService`, which the ingestion module also uses to draft listing
  blurbs.
- On the web side, only three places outside the planner's own files reach
  into it: the home page (`PlannerPrompt`), the activity page
  (`AddToPlanButton`) and the analytics event list.

The home page already renders `WeeklyPicks` or `WeekendPicks` directly under
the planner prompt, so the page that this change asks for exists today below
the fold.

## Goals / Non-Goals

**Goals:**

- Delete every planner file, route, event and test in one change.
- Leave the home page showing listings first, with no new components.

**Non-Goals:**

- Redesigning the weekend or weekly picks sections.
- New landing pages, a newsletter or any other growth feature. Those are
  separate proposals.
- Changing how ingestion drafts blurbs.

## Decisions

### Delete, do not hide

The planner is removed from the codebase, not put behind a flag or left
unlinked. AGENTS.md asks for obsolete code to go, and a hidden 6,000-line
feature still has to be read, type-checked and tested on every change. Git
history keeps it if it is ever wanted back.

### `/plan` returns 404, with no redirect

AGENTS.md rules out compatibility layers for unreleased contracts. `/plan` was
never in the sitemap, and analytics show no visitor reached it, so there are
no inbound links to preserve. Alternative considered: a permanent redirect to
`/`. Rejected as a compatibility shim for traffic that does not exist.

### Reuse the existing picks sections as the hero

The hero keeps its headline and paragraph. `PlannerPrompt` and the "No account
needed" line beneath it are removed, and the existing
`guide ? WeeklyPicks : WeekendPicks` branch follows straight after.
Alternative considered: a new hero component with a featured event. Rejected
for now, because with a handful of visitors there is no evidence about what a
better hero would be, and the picks sections already work.

### Rename the first nav item to "This week"

"Plan" described the planner. "This week" matches the home page headline and
the mobile tab bar keeps two short labels. The item still matches only `/`;
the `/plan` match goes.

### Drop `source` from `calendar_added`

`source` told a plan download from an activity download. With one source left,
the property carries no information. The event type becomes
`{ activity_slug: string }`. No recorded event has ever had `source: "plan"`.

### Simplify the Gemini quota counter

`GeminiQuotaService.tryConsume` takes a purpose (`parse`, `relevance`,
`blurb`) and reserves shares of the daily limit so that visitor searches are
never starved by background work. With blurb drafting as the only caller,
there is nothing to protect. The purpose parameter and both share constants
are removed, and the service counts every request against
`GEMINI_DAILY_REQUEST_LIMIT`. Alternative considered: keep the 20% blurb cap.
Rejected, because it would throttle the only remaining use for the benefit of
callers that no longer exist. The environment variables do not change.

## Risks / Trade-offs

- [Blurb drafting can now use the whole daily Gemini quota] → That is the
  intent. The limit itself still applies, and ingestion already falls back
  when `tryConsume` returns false.
- [The Growth dashboard's "Key actions" insight references removed events] →
  The insight shows them as empty series. Asher edits the insight after
  deploy; this is listed in the tasks as a follow-up, not as agent work.
- [A visitor who liked the planner loses it] → Analytics show no such
  visitor.

## Migration Plan

One deploy, no data migration. Rollback is a revert of the merge commit.

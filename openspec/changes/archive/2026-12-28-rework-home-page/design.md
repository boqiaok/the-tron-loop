## Context

`/` currently fetches one-off "highlights" for Saturday and Sunday of the
current week, tier counts for the week, a count for next week and the weekly
guide. `HomePage` renders the guide or `WeekendPicks`, then three `TierCard`
links that show counts. `/whats-on` is a client explorer (`WhatsOnExplorer`)
with week scope, four tier tabs, search, a filter rail and pagination. Its
default tier is `highlights`.

The site has little one-off content in some weeks, but always has weekly
sessions, exhibitions and food guides.

## Goals / Non-Goals

**Goals:**

- A visitor sees real listings on the first screen in every week of the year.
- A visitor who knows what they want can search or jump to a filtered list in
  one step.
- Food guides are reachable from the home page and the header.

**Non-Goals:**

- Personalisation, accounts or saved preferences.
- New endpoints, new data sources or new analytics events.
- Share preview images (a separate change).

## Decisions

### A feed of sections, not the listing explorer

Three shapes were considered.

1. **Put the listing explorer on `/`.** Rejected. The explorer is scoped to
   one week and one tab, so it is empty in exactly the weeks that cause the
   problem. Its tabs, search, sort and filter rail fill the first mobile
   screen before any listing. It also leaves food guides off the page and
   makes `/` and `/whats-on` duplicates for search engines.
2. **Keep the page and fix the empty state.** Rejected. It removes the zeros
   but the page still shows counts instead of content.
3. **A feed of short sections with real rows.** Chosen. Each section answers
   one question (what is coming, what runs every week, what can I visit any
   day, where do I eat), shows a few rows and links to the full list. Empty
   sections disappear, so the page is as long as the content allows.

### Section order and sizes

| Section | Source | Rows | "See all" target |
| --- | --- | --- | --- |
| Editors' picks | weekly guide for the current week, when it has items | all | `/picks` |
| Coming up | `getActivities`, tier `highlights`, from today to the Sunday of next week, sorted by date | 8 | `/whats-on` or `/whats-on?scope=next-week` (see below) |
| Every week | `getRegularActivities()` | 4 | `/whats-on?tier=regular` |
| Exhibitions on now | `getActivities`, tier `exhibitions`, current week | 4 | `/whats-on?tier=exhibitions` |
| Where to eat | `FOOD_GUIDES` | 4 links | `/eat` |

"Coming up" spans two weeks because a single week is often empty. The API
lists one week per request, so the page asks for each week and merges them.
`ActivityRow` takes an optional day label for these rows, so no day grouping
is needed. Its "See all" link goes to this week
when this week has highlights, otherwise to next week.

Rows reuse `ActivityRow`; exhibitions reuse the existing exhibition card. No
new card component.

If every activity section is empty, the page shows one sentence and the food
guides. No zero is printed anywhere.

### Search and shortcuts

The search field is a plain GET form to `/whats-on` with `q` and `tier=all`,
so it works without client JavaScript and the home page stays a Server
Component. Under it, a row of links: Today, This weekend, Free, Family, Every
week, Exhibitions, Eat. Each is an ordinary link to an existing filtered URL.

This replaces the "no text field" scenario from `remove-day-planner`. That
rule existed to keep the planner prompt out; a search field that leads to
listings does not bring it back.

### Header

`NAV_ITEMS` gains `{ href: "/eat", label: "Eat" }`, matching `/eat` and
`/eat/*`. Desktop shows four pills. The mobile tab bar becomes three columns;
About stays in the top bar. "Learn English" stays in the footer and is
reachable from the "Every week" section.

### Listing default tab

When `/whats-on` is opened with no `tier` parameter and the week has no
highlights, the page uses the "Everything" tier. An explicit `tier` in the
URL is always honoured. The page already loads the tier counts, so this costs
no extra request. The canonical URL keeps following the tier actually shown.

## Risks / Trade-offs

- The home page makes five API calls per request instead of four, all in
  parallel.
- The Everything tab on `/whats-on` now includes weekly-rule activities, so a
  home search finds them.
- Removing the weekend filter chips and "Near me" from `/` loses a feature
  nobody is recorded using → the same filters remain on `/whats-on`.
- "This week" as the nav label while "Coming up" includes next week → kept,
  because the page still leads with this week when it has content.
- A third mobile tab narrows each tab → three short labels fit at 320px;
  check in the browser.

## Open Questions

None.

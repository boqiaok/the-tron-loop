# Spec Delta

## Purpose

Counts anonymous visitors and their key actions on the public site, without
cookies or personal data, so monthly and weekly active visitors, returning
visitors and acquisition channels can be measured.

## ADDED Requirements

### Requirement: Anonymous visitor identifier
The public site SHALL identify a browser with a random UUID kept in
`localStorage`. It SHALL NOT set a cookie for analytics or derive the
identifier from the IP address or the device.

#### Scenario: First visit creates an identifier
- **WHEN** a browser with no stored identifier opens any public page
- **THEN** a new random UUID is stored in `localStorage`
- **AND** the page view event carries that UUID

#### Scenario: Later visits reuse the identifier
- **WHEN** the same browser opens another public page 3 days later
- **THEN** the event carries the same UUID as the first visit

#### Scenario: Storage is unavailable
- **WHEN** `localStorage` throws on access, as in some private windows
- **THEN** the page still renders and works
- **AND** events carry a UUID that lasts only for the current page load

### Requirement: Page views are recorded
Each navigation to a public page SHALL send one `page_view` event with the
URL path (without its query string), the referring host when it differs from
the site's own host, and the `utm_source`, `utm_medium` and `utm_campaign`
query values when they are present.

#### Scenario: Page view from a social post
- **WHEN** a visitor opens `/school-holidays?utm_source=facebook&utm_medium=social&utm_campaign=2026-12-14` from `www.facebook.com`
- **THEN** one `page_view` event is recorded with path `/school-holidays`, referrer host `www.facebook.com`, source `facebook`, medium `social` and campaign `2026-12-14`

#### Scenario: Client-side navigation
- **WHEN** a visitor moves from `/` to `/whats-on` without a full page load
- **THEN** a second `page_view` event is recorded with path `/whats-on`

#### Scenario: Admin pages are not tracked
- **WHEN** an administrator opens `/admin/review`
- **THEN** no event is sent

### Requirement: Key actions are recorded
The public site SHALL record `outbound_click` when a visitor opens an
activity's organiser listing, `calendar_added` when a calendar file is
downloaded, `share` when the share button is used, and `plan_built` when a
day plan is returned. Activity events SHALL carry the activity slug.

#### Scenario: Organiser link
- **WHEN** a visitor opens the organiser listing from `/activities/night-market`
- **THEN** an `outbound_click` event is recorded with activity slug `night-market`

#### Scenario: Calendar download from a plan
- **WHEN** a visitor downloads the calendar file for a built plan
- **THEN** a `calendar_added` event is recorded without an activity slug

#### Scenario: Plan build fails
- **WHEN** the itinerary request fails with a network error
- **THEN** no `plan_built` event is recorded

### Requirement: Event endpoint validates input
`POST /api/v1/events` SHALL accept only the five known event names, a UUID
visitor ID, a path that starts with `/` and is at most 512 characters, and
optional fields within their length limits. It SHALL answer 204 for an
accepted event and 400 for anything else.

#### Scenario: Valid event
- **WHEN** a client posts `{"visitorId": "<uuid>", "name": "page_view", "path": "/"}`
- **THEN** the response is 204 with an empty body

#### Scenario: Unknown event name
- **WHEN** a client posts an event named `purchase`
- **THEN** the response is 400 and nothing is stored

#### Scenario: Empty body
- **WHEN** a client posts `{}`
- **THEN** the response is 400 and nothing is stored

#### Scenario: Unknown field
- **WHEN** a client posts a valid event with an extra field `email`
- **THEN** the response is 400 and nothing is stored

### Requirement: Bots and opted-out browsers are excluded
The server SHALL silently drop events whose user agent identifies a bot,
crawler, spider or headless browser, while still answering 204. Browsers
that signal Do Not Track or Global Privacy Control SHALL send no events.

#### Scenario: Search engine crawler
- **WHEN** an event arrives with the user agent `Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)`
- **THEN** the response is 204 and the event is not stored

#### Scenario: Global Privacy Control
- **WHEN** a browser with `navigator.globalPrivacyControl === true` opens a public page
- **THEN** no event is sent

### Requirement: Events are stored without personal data
A stored event SHALL hold only the visitor UUID, event name, path, referrer
host, the three UTM values, activity slug and the server's receive time. It
SHALL NOT hold an IP address, user agent, full referrer URL or query string.

#### Scenario: Stored columns
- **WHEN** an accepted page view is written to the database
- **THEN** the row contains no IP address, user agent or query string

### Requirement: Events are written in batches
The server SHALL hold accepted events in memory and write them in one batch
when 15 minutes have passed since the last write, when 500 events are
waiting, or when the server shuts down. It SHALL hold at most 5,000 unwritten
events and drop newer ones beyond that.

#### Scenario: Batch size reached
- **WHEN** the 500th unwritten event is accepted
- **THEN** all 500 events are written in one insert

#### Scenario: No events waiting
- **WHEN** the 15-minute timer fires with no events waiting
- **THEN** no database query is made

#### Scenario: Graceful shutdown
- **WHEN** the server receives SIGTERM with 12 events waiting
- **THEN** the 12 events are written before the process exits

#### Scenario: Database write fails
- **WHEN** a batch write fails because the database is unreachable
- **THEN** the error is logged, the events stay waiting for the next write, and the endpoint keeps answering 204

#### Scenario: Buffer full
- **WHEN** 5,000 events are waiting and another event is accepted
- **THEN** the new event is dropped and a warning is logged at most once per minute

### Requirement: Metric definitions are documented
The repository SHALL document how MAU, WAU, the week-on-week returning rate
and the 28-day returning rate are computed from stored events, with SQL that
runs against the `visitor_events` table.

#### Scenario: Monthly active visitors
- **WHEN** the documented MAU query runs
- **THEN** it returns the number of distinct visitor IDs with at least one event in the last 30 days

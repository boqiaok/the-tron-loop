# visitor-analytics Specification

## Purpose

Counts anonymous visitors and their key actions on the public site, without
cookies, so that monthly and weekly active visitors, returning visitors and
acquisition channels can be measured.

## Requirements

### Requirement: Visitors are counted without cookies
The public site SHALL identify a browser with an anonymous ID kept in
`localStorage`, and SHALL NOT set any analytics cookie. The site SHALL keep
working when storage or the analytics service is unavailable.

#### Scenario: No analytics cookie
- **WHEN** a browser with no stored data opens `/` and then `/whats-on`
- **THEN** no cookie whose name starts with `ph_` is set
- **AND** both page views carry the same anonymous ID

#### Scenario: Analytics blocked
- **WHEN** requests to `/ph/*` fail, for example because an ad blocker blocks them
- **THEN** every page renders and every button works as before

### Requirement: Page views are recorded on every navigation
The public site SHALL record one page view per navigation, including
client-side navigation, with the referrer and any `utm_source`,
`utm_medium` and `utm_campaign` values in the URL.

#### Scenario: Page view from a social post
- **WHEN** a visitor opens `/school-holidays?utm_source=facebook&utm_medium=social&utm_campaign=2026-12-14`
- **THEN** one page view is recorded for `/school-holidays` with source `facebook`, medium `social` and campaign `2026-12-14`

#### Scenario: Client-side navigation
- **WHEN** a visitor moves from `/` to `/whats-on` without a full page load
- **THEN** a second page view is recorded for `/whats-on`

### Requirement: Admin pages and opted-out browsers send nothing
No analytics event SHALL be sent from a page under `/admin`, or from a
browser that signals Do Not Track.

#### Scenario: Admin page
- **WHEN** an administrator opens `/admin/review`
- **THEN** no request is sent to `/ph/*`

#### Scenario: Do Not Track
- **WHEN** a browser with `navigator.doNotTrack === "1"` opens `/`
- **THEN** no request is sent to `/ph/*`

### Requirement: Key actions are recorded
The public site SHALL record:

- `outbound_click` when a visitor opens an activity's organiser listing;
- `calendar_added` when a calendar file is downloaded;
- `share` when the share button is used;
- `planner_submitted` when a planner request is sent;
- `plan_built` when a day plan is returned.

Activity events SHALL carry `activity_slug`.

#### Scenario: Organiser link
- **WHEN** a visitor opens the organiser listing from `/activities/night-market`
- **THEN** one `outbound_click` event is recorded with `activity_slug` `night-market`

#### Scenario: Calendar download from a plan
- **WHEN** a visitor downloads the calendar file for a built plan
- **THEN** one `calendar_added` event is recorded with `source` `plan` and no `activity_slug`

#### Scenario: Plan build fails
- **WHEN** the itinerary request fails with a network error
- **THEN** no `plan_built` event is recorded

### Requirement: No personal data in events
Custom events SHALL carry only the properties listed in this spec. They
SHALL NOT include planner text typed by the visitor, email addresses or any
other free text.

#### Scenario: Planner text is not sent
- **WHEN** a visitor submits "free things with kids on Saturday" to the planner
- **THEN** the `planner_submitted` event has no property containing that text

### Requirement: Metrics are documented
The repository SHALL document where the analytics data lives, every event
name and property, how MAU, WAU and the weekly returning rate are read in
PostHog, and the known biases.

#### Scenario: Reading MAU
- **WHEN** someone follows the MAU steps in `docs/analytics.md`
- **THEN** they reach a PostHog insight showing unique visitors for the last 30 days

### Requirement: Venue link clicks are recorded
The public site SHALL record a `venue_click` event when a visitor opens a
venue's maps link, source link or website link from a food guide. The event
SHALL carry `venue_slug`, `guide` and `link`, where `link` is one of `map`,
`source` or `website`, and no other property.

#### Scenario: Maps link
- **WHEN** a visitor opens the maps link for Rocket Coffee Roasters on `/eat/coffee`
- **THEN** one `venue_click` event is recorded with `venue_slug` `rocket-coffee-roasters`, `guide` `coffee` and `link` `map`

#### Scenario: Analytics blocked
- **WHEN** requests to `/ph/*` fail and a visitor opens a venue's website link
- **THEN** the website opens as normal

# Spec Delta

## ADDED Requirements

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

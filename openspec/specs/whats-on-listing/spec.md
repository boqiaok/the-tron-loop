# whats-on-listing Specification

## Purpose

TBD - created by archiving change rework-home-page. Update Purpose after archive.

## Requirements

### Requirement: The listing page opens on a tab with listings
When `/whats-on` is opened without a `tier` parameter, the page SHALL show the
Highlights tab if the chosen week has at least one highlight, and otherwise
the Everything tab. A `tier` parameter in the address SHALL always be
honoured.

#### Scenario: Week with highlights
- **WHEN** a visitor opens `/whats-on` in a week with five highlights
- **THEN** the Highlights tab is selected

#### Scenario: Week without highlights
- **WHEN** a visitor opens `/whats-on` in a week with no highlights, eleven weekly sessions and thirteen exhibitions
- **THEN** the Everything tab is selected and listings are shown

#### Scenario: Explicit tab
- **WHEN** a visitor opens `/whats-on?tier=highlights` in a week with no highlights
- **THEN** the Highlights tab is selected and its empty message is shown

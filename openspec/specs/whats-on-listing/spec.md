# whats-on-listing Specification

## Purpose

Lets a visitor browse and filter one week of activities at `/whats-on`, and
makes sure the page opens on a tab that has something to show.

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

### Requirement: Tabs with nothing in them are left out
A listing tab whose count for the chosen week is zero SHALL NOT be shown,
unless it is the selected tab.

#### Scenario: Week without highlights
- **WHEN** a visitor opens `/whats-on` in a week with no highlights
- **THEN** the tabs are Every week, Exhibitions and Everything, each with a count above zero

#### Scenario: Empty tab opened by its address
- **WHEN** a visitor opens `/whats-on?tier=highlights` in a week with no highlights
- **THEN** the Highlights tab is shown as selected

### Requirement: Category counts match the Everything tab
The category counts beside the listing SHALL include every activity the
Everything tab lists for that week, weekly activities included.

#### Scenario: Weekly community groups
- **WHEN** a week has two dated community activities and nine weekly community groups
- **THEN** the Community count is 11


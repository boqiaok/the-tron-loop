# home-page Specification

## Purpose

Shows a visitor what is on in Hamilton this week as soon as they open the
site, and gives them the few destinations they need to go deeper.

## Requirements

### Requirement: The home page leads with this week's listings
The home page SHALL show real listings directly under its headline, with no
text input or other step before them. It SHALL show the editors' picks for the
current week when a guide with at least one item is published, and otherwise
the highlight listings for the coming weekend.

#### Scenario: A guide is published for this week
- **WHEN** a visitor opens `/` in a week whose guide has three picks
- **THEN** the three picks are the first content under the headline

#### Scenario: No guide this week
- **WHEN** a visitor opens `/` in a week with no published guide
- **THEN** the weekend's highlight listings are the first content under the headline

#### Scenario: Nothing to type
- **WHEN** a visitor opens `/`
- **THEN** the page contains no text field or text area

### Requirement: The site has no day planner
The public site SHALL NOT offer a day planner. The path `/plan` SHALL respond
with 404, and activity pages SHALL NOT offer an "Add to plan" action. The API
SHALL NOT expose any route under `/api/v1/discovery`.

#### Scenario: Old planner address
- **WHEN** a visitor opens `/plan`
- **THEN** the response status is 404

#### Scenario: Activity page actions
- **WHEN** a visitor opens `/activities/night-market`
- **THEN** the page offers the organiser link, the calendar download and the share button
- **AND** it offers no action that starts a plan

#### Scenario: Removed endpoints
- **WHEN** a client sends `POST /api/v1/discovery/recommendations`
- **THEN** the response status is 404

### Requirement: Navigation names three destinations
The site header SHALL link to exactly three destinations: "This week" (`/`),
"What’s on" (`/whats-on`) and "About" (`/about`). The header SHALL mark the
destination that matches the current page.

#### Scenario: Home is current
- **WHEN** a visitor is on `/`
- **THEN** "This week" is marked as the current page

#### Scenario: Activity page
- **WHEN** a visitor is on `/activities/night-market` on a desktop screen
- **THEN** "What’s on" is marked as the current page

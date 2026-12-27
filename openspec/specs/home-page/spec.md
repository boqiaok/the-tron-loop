# home-page Specification

## Purpose

Shows a visitor what is on in Hamilton this week as soon as they open the
site, and gives them the few destinations they need to go deeper.

## Requirements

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

### Requirement: The home page is a feed of real listings
The home page SHALL show listings as rows or cards, never as counts alone. It
SHALL show these sections in this order, each with a link to its full list:
the editors' picks for the current week when a guide with at least one item is
published; "Coming up", up to eight one-off events from today to the Sunday of
next week in date order; "Every week", up to four weekly sessions;
"Exhibitions on now", up to four exhibitions; and "Where to eat", a link to
each food guide.

#### Scenario: A normal week
- **WHEN** a visitor opens `/` in a week with five one-off events, eleven weekly sessions and thirteen exhibitions
- **THEN** the page lists the five events, four weekly sessions and four exhibitions, and links to all four food guides

#### Scenario: This week is quiet
- **WHEN** a visitor opens `/` in a week with no one-off events while next week has twelve
- **THEN** "Coming up" lists eight of next week's events in date order
- **AND** its "See all" link opens next week's listings

#### Scenario: A weekly session has started today
- **WHEN** a visitor opens `/` on Monday afternoon and a weekly group met on Monday morning
- **THEN** "Every week" lists sessions still to come this week before that group

#### Scenario: A guide is published
- **WHEN** a visitor opens `/` in a week whose guide has three picks
- **THEN** the three picks are the first section, above "Coming up"

### Requirement: Empty sections are left out
The home page SHALL omit any section that has no items and SHALL NOT display
a count of zero. When no activity section has items, it SHALL show a single
sentence saying new listings are on the way, followed by the food guides.

#### Scenario: No one-off events for two weeks
- **WHEN** a visitor opens `/` and there are no one-off events from today to the Sunday of next week
- **THEN** the page has no "Coming up" section and starts with the next section that has items

#### Scenario: No zero is shown
- **WHEN** a visitor opens `/` in any week
- **THEN** the page text contains no count of "0" for activities, highlights, events or sessions

### Requirement: The home page offers search and shortcuts
The home page SHALL show a search field above the sections that submits to
the listing page and searches every tier. It SHALL show shortcut links for
Today, This weekend, Free, Family, Every week, Exhibitions, Learn English and
Eat, leaving out Family, Every week or Exhibitions in a week when its list is
empty. The page SHALL NOT contain any other text field.

#### Scenario: Searching from home
- **WHEN** a visitor types "market" in the home page search field and submits
- **THEN** the browser opens `/whats-on` showing every tier filtered by "market"

#### Scenario: A shortcut
- **WHEN** a visitor follows the "Free" shortcut
- **THEN** the listing page opens with the cost filter set to free

#### Scenario: No family activities this week
- **WHEN** a visitor opens `/` in a week with no family activities
- **THEN** the shortcuts do not include "Family"

### Requirement: Navigation names five destinations
The site header SHALL link to exactly five destinations: "This week" (`/`),
"What’s on" (`/whats-on`), "English" (`/learn-english`), "Eat" (`/eat`) and
"About" (`/about`). The header SHALL mark the destination that matches the
current page. On mobile the tab bar SHALL show This week, What’s on, English
and Eat.

#### Scenario: Home is current
- **WHEN** a visitor is on `/`
- **THEN** "This week" is marked as the current page

#### Scenario: Activity page
- **WHEN** a visitor is on `/activities/night-market` on a desktop screen
- **THEN** "What’s on" is marked as the current page

#### Scenario: Food guide
- **WHEN** a visitor is on `/eat/coffee`
- **THEN** "Eat" is marked as the current page

# english-guide Specification

## Purpose

Helps someone learning English find a weekly conversation group or class in
Hamilton that suits their day, budget and time, at `/learn-english`.

## Requirements

### Requirement: The guide shows the next session first
The guide SHALL show, above the list, the next English session still to start,
with when it is, its name, its venue and its cost when known, linking to its
page.

#### Scenario: A session later today
- **WHEN** a visitor opens `/learn-english` on Tuesday at 14:00 and a group meets on Tuesday at 19:00
- **THEN** the page shows "Today 19:00" with that group's name as the next session

#### Scenario: Today's sessions have started
- **WHEN** a visitor opens `/learn-english` on Tuesday at 21:00 and a group meets on Wednesday at 10:00
- **THEN** the next session shown is "Tomorrow 10:00" with that group's name

### Requirement: Sessions are listed from today
The guide SHALL list sessions grouped by weekday, starting with today and
labelling today and tomorrow as such.

#### Scenario: Opened on a Tuesday
- **WHEN** a visitor opens `/learn-english` on a Tuesday
- **THEN** the first group of sessions is labelled "Today · Tuesday" and Monday's sessions come last

### Requirement: Sessions can be narrowed with one tap
The guide SHALL offer filters for all sessions, today's sessions, free groups
and evening sessions, each showing how many sessions it has. The "Today" filter
SHALL count only sessions that have not finished. A filter with no sessions
SHALL be left out.

#### Scenario: Evenings
- **WHEN** a visitor chooses "Evenings"
- **THEN** only sessions starting at 17:00 or later are listed

#### Scenario: Nothing today
- **WHEN** no English group meets today
- **THEN** the "Today" filter is not shown

#### Scenario: Today's sessions are over
- **WHEN** every session meeting today has finished
- **THEN** the "Today" filter is not shown

### Requirement: A weekly activity's page says when it repeats
The page for an activity that repeats SHALL show the days it comes round on,
such as "Every Wednesday", and SHALL NOT show the date the series began as if
it were the next date. A page for an activity with no photo SHALL NOT show an
empty image area.

#### Scenario: Weekly group
- **WHEN** a visitor opens the page of a group that meets every Wednesday at 19:00
- **THEN** the page shows "Every Wednesday · 19:00"

### Requirement: Groups on a break are shown apart

A weekly activity whose repeat rule has an end date that has passed SHALL NOT be listed as a session to attend on the English guide, the home page or the What's on listing. The English guide SHALL list such groups under "On a break" with the day they last met. Their activity page SHALL say the group is on a break and SHALL NOT offer a calendar file.

#### Scenario: A term-time group during the holidays

- **WHEN** a visitor opens the English guide after a group's last session of the term
- **THEN** the group is not in the next-session card, the filters or the day list
- **AND** it appears under "On a break" with "Last met" and the date

#### Scenario: A group on its last day

- **WHEN** today is the end date of a group's repeat rule
- **THEN** the group is still listed as a session to attend

#### Scenario: Holiday notice above the sessions

- **WHEN** at least one group is on a break and at least one is still listed
- **THEN** a notice above the sessions says some groups have stopped and asks the visitor to confirm with the organiser

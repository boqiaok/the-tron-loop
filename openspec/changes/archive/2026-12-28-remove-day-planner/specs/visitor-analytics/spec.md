# Spec Delta

## ADDED Requirements

### Requirement: Visitor actions are recorded
The public site SHALL record:

- `outbound_click` when a visitor opens an activity's organiser listing;
- `calendar_added` when a calendar file is downloaded;
- `share` when the share button is used.

`outbound_click` and `calendar_added` SHALL carry `activity_slug`.

#### Scenario: Organiser link
- **WHEN** a visitor opens the organiser listing from `/activities/night-market`
- **THEN** one `outbound_click` event is recorded with `activity_slug` `night-market`

#### Scenario: Calendar download
- **WHEN** a visitor downloads the calendar file from `/activities/night-market`
- **THEN** one `calendar_added` event is recorded with `activity_slug` `night-market` and no other property

### Requirement: Events carry no personal data
Custom events SHALL carry only the properties listed in this spec. They
SHALL NOT include email addresses or any free text.

#### Scenario: Share carries only the path
- **WHEN** a visitor uses the share button on `/activities/night-market`
- **THEN** the `share` event has the property `path` and no other property

## REMOVED Requirements

### Requirement: Key actions are recorded
**Reason**: Two of its five events, `planner_submitted` and `plan_built`, and
two of its three scenarios describe the day planner, which this change
removes. "Visitor actions are recorded" replaces it with the three events
that remain.
**Migration**: None. No planner event was ever recorded in production.

### Requirement: No personal data in events
**Reason**: Its only scenario is about text typed into the planner. "Events
carry no personal data" keeps the rule and tests it on an event that still
exists.
**Migration**: None.

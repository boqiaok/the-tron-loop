## ADDED Requirements

### Requirement: A venue entry says what sets it apart
Each venue entry SHALL show one best-for label and an "Order" line naming
dishes when any are recorded. Each entry other than the top pick, whose reason
stands in its place, SHALL show one line saying how widely the venue is
recommended. A recorded caveat SHALL be labelled "Mixed views" and be visually
distinct from the reason.

#### Scenario: Dishes to order
- **WHEN** a visitor opens `/eat/asian` and reads the entry for Penang Street Food
- **THEN** the entry has an "Order" line naming laksa, char kway teow and nasi lemak

#### Scenario: No dishes recorded
- **WHEN** a venue has no dishes recorded
- **THEN** its entry shows no "Order" line

#### Scenario: Best for and evidence
- **WHEN** a visitor reads a venue entry that is not the top pick
- **THEN** it shows one best-for label and one line saying how widely the venue is recommended

#### Scenario: Caveat
- **WHEN** a visitor reads the entry for Hayes Common on `/eat/coffee`
- **THEN** the caveat is labelled "Mixed views"


### Requirement: Each guide leads with a top pick
Each guide SHALL name exactly one of its venues as the top pick and SHALL show
it first, in a card larger than the others, with a label "Top pick" and a
sentence giving the reason. The remaining venues SHALL follow with the most
widely recommended first. Guides SHALL NOT number their venues.

#### Scenario: Top pick comes first
- **WHEN** a visitor opens `/eat/asian`
- **THEN** the first entry is labelled "Top pick" and gives a reason
- **AND** no other entry carries that label

#### Scenario: Order of the rest
- **WHEN** a guide has a venue recommended across several threads and a venue with one recommendation
- **THEN** the first of these is listed before the second

### Requirement: Venue reasons are distinct
No two venues SHALL begin their reason with the same four words.

#### Scenario: Repeated opening
- **WHEN** two venues' reasons both begin "Several locals recommend it"
- **THEN** the test suite fails

### Requirement: Guide cards name the top pick
Wherever a guide is linked as a card, on `/eat` and in the home page's "Where
to eat" section, the card SHALL name the guide's top pick.

#### Scenario: Hub card
- **WHEN** a visitor opens `/eat`
- **THEN** the card for each guide shows "Top pick" followed by a venue name

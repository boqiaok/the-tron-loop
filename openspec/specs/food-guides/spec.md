# food-guides Specification

## Purpose

Helps people find somewhere good to eat or drink in Hamilton through short,
hand-picked guides in which every recommendation names its evidence.

## Requirements

### Requirement: Guides are published at stable addresses
The public site SHALL serve a hub at `/eat` that links to every guide, and one
page per guide at `/eat/<guide>`. An address that names no guide SHALL respond
with 404.

#### Scenario: Hub lists the guides
- **WHEN** a visitor opens `/eat`
- **THEN** the page links to `/eat/coffee`, `/eat/cheap-eats`, `/eat/asian` and `/eat/dinner`

#### Scenario: Unknown guide
- **WHEN** a visitor opens `/eat/brunch-for-dogs`
- **THEN** the response status is 404

### Requirement: A venue entry shows what a visitor needs to choose and go
Each venue on a guide SHALL show its name, its kind, its street address, one
sentence on why it is recommended, a link that opens the venue in a maps
service, and a link to the public discussion or article the recommendation
comes from. It SHALL show a link to the venue's website when one is recorded,
and a caveat when one is recorded.

#### Scenario: Venue with a caveat
- **WHEN** a visitor opens `/eat/coffee` and reads the entry for Hayes Common
- **THEN** the entry shows its address, its reason, a maps link and a source link
- **AND** it shows the caveat that some locals think it has slipped

#### Scenario: Venue without a website
- **WHEN** a venue has no website recorded
- **THEN** its entry shows no website link

### Requirement: Guides make no claim that goes stale quickly
A guide SHALL NOT show star ratings, review counts, prices or opening hours.
Each guide SHALL show the date on which its venues were last checked, and
SHALL tell the visitor to confirm details with the venue.

#### Scenario: No ratings
- **WHEN** a visitor opens `/eat/dinner`
- **THEN** no entry shows a star rating, a review count, a price or opening hours

#### Scenario: Checked date
- **WHEN** the venue data was last checked on 12 January 2027
- **THEN** every guide shows "Last checked 12 January 2027"

### Requirement: A venue is recorded once
A venue that belongs to more than one guide SHALL show the same name, address,
reason and links on each of them.

#### Scenario: Shared venue
- **WHEN** Shanxi Noodles appears on both `/eat/cheap-eats` and `/eat/asian`
- **THEN** both entries show the same address and the same reason

### Requirement: Guides can be found by search engines and from every page
Each guide and the hub SHALL have its own title, description and canonical
address, SHALL be listed in the sitemap, and each guide SHALL describe its
venues as a list in structured data. The site footer SHALL link to `/eat`.

#### Scenario: Sitemap
- **WHEN** a crawler fetches `/sitemap.xml`
- **THEN** it lists `/eat` and the four guide addresses

#### Scenario: Structured data
- **WHEN** a crawler fetches `/eat/coffee`
- **THEN** the page carries an `ItemList` with one item per venue on the guide, each with a name and a street address

#### Scenario: Footer link
- **WHEN** a visitor is on `/about`
- **THEN** the footer links to `/eat`

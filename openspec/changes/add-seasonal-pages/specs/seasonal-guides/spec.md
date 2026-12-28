# Spec Delta

## Purpose

Public landing pages that gather existing whatson listings for a dated
season in Hamilton, such as the school summer holidays or Christmas and New
Year, so that visitors searching for those seasons find a direct answer.

## ADDED Requirements

### Requirement: School holidays page lists family activities
`/school-holidays` SHALL list published family activities during the current
or next listed school holiday period, grouped by day. The listing starts at
the later of today and the first holiday day, and covers at most 14 days,
ending no later than the last holiday day. All dates are in Pacific/Auckland.

#### Scenario: Before the holidays start
- **WHEN** a visitor opens `/school-holidays` on 12 December 2026
- **THEN** the page lists family activities from 19 December 2026 to 1 January 2027 inclusive, grouped by day

#### Scenario: During the holidays
- **WHEN** a visitor opens `/school-holidays` on 28 January 2027
- **THEN** the page lists family activities from 28 January to 3 February 2027 inclusive

#### Scenario: No family activities found
- **WHEN** no family activity is listed in the window
- **THEN** the page says that nothing is listed yet and links to `/whats-on`

### Requirement: Christmas and New Year page lists matching activities
`/christmas-new-year` SHALL list published activities whose title or tag
names contain a Christmas or New Year word, as whole words and ignoring
case. It covers 1 December to 2 January, starting at the later of today and
1 December, and spans at most 14 days, grouped by day.

#### Scenario: Matching titles
- **WHEN** listings titled "Santa Parade", "Carols by Candlelight", "New Year's Eve Fireworks" and "Saturday Farmers Market" fall in the window
- **THEN** the first three are listed and the market is not

#### Scenario: Word boundaries
- **WHEN** a listing is titled "Scarolina Dance Night"
- **THEN** it is not listed

#### Scenario: Window crosses the year
- **WHEN** a visitor opens `/christmas-new-year` on 24 December 2026
- **THEN** the page lists matching activities from 24 December 2026 to 2 January 2027 inclusive

### Requirement: Pages stay available outside their season
Outside its season, each seasonal page SHALL answer with status 200, state
when the season next runs (or that no dates are listed yet), list no
activities, and link to `/whats-on`.

#### Scenario: After the summer holidays
- **WHEN** a visitor opens `/school-holidays` on 10 February 2027 and no later holiday period is listed
- **THEN** the response status is 200 and the page says that no school holiday dates are listed yet, with a link to `/whats-on`

#### Scenario: Christmas page in March
- **WHEN** a visitor opens `/christmas-new-year` on 15 March 2027
- **THEN** the response status is 200 and the page says that the season runs from 1 December to 2 January

### Requirement: Listings API failure shows an error state
When the activities API fails, a seasonal page SHALL show the public error
state that the other public pages show, rather than an empty listing.

#### Scenario: API unavailable
- **WHEN** the activities API returns 503 while `/school-holidays` renders
- **THEN** the visitor sees the public error page with its retry action, not a page that claims nothing is listed

### Requirement: Seasonal pages are discoverable
Each seasonal page SHALL have its own title, meta description and
self-referencing canonical URL, and both pages SHALL appear in
`sitemap.xml`. While a season is running, the site footer SHALL link to its
page.

#### Scenario: Metadata
- **WHEN** a crawler fetches `/school-holidays`
- **THEN** the title contains "School holiday activities in Hamilton" and the canonical URL is `https://whson.com/school-holidays`

#### Scenario: Sitemap
- **WHEN** `sitemap.xml` is requested
- **THEN** it contains `https://whson.com/school-holidays` and `https://whson.com/christmas-new-year`

#### Scenario: Footer during the season
- **WHEN** any public page renders on 20 December 2026
- **THEN** the footer links to both `/school-holidays` and `/christmas-new-year`

#### Scenario: Footer out of season
- **WHEN** any public page renders on 15 March 2027
- **THEN** the footer links to neither seasonal page

# Changelog

## Unreleased — Ready to be shown

- The sample plan is now IRONMAN Vietnam, a real plan from the last evaluation, shown with the race
  and travel records and their evidence
- When no plan can be made, the message links to the sample
- README rewritten to be read in a few minutes; the reasoning moved to docs/ENGINEERING.md

## Unreleased — Two races side by side

- `/compare`: date, entry, fee, time difference, flight, entry rules, danger level, course and
  conditions of two races from the records, each with its state, day and source. No ranking.
  What nobody has checked is said, and kept apart from what does not apply to the kind of race.
  Reached from the directory and every race page; the address can be shared

## Unreleased — What an athlete needs on site (Phase 7F.2)

- Preparation by kind of race: triathlon, road, road ultra, trail, HYROX. It now covers the days
  between arrival and the way home
- The checklist starts with what the race itself requires, item by item, from its confirmed record
- Start, bags, bike check-in, aid stations, getting there and where to stay for 19 races. Last year's
  details are shown as reference only while the next edition's are not out
- Food import rules for Hong Kong, Singapore, Vietnam, Malaysia and Indonesia; liquid rules at more
  airports for the flight home; local transport for six countries and regions
- A race that is not in the directory asks for its host country. Its danger level is checked before
  anything is generated, and the entry and customs rules of that country go into the plan. If the
  search finds another country, the page says so and leaves out what depends on it
- An unlisted race whose name or venue is in a country at danger level 2 or higher is stopped or
  warned about. Any other unlisted race says that its place has not been checked

## Unreleased — Travel facts with sources, by passport (Phase 7F.1)

- Entry, customs, airport security and danger information for 71 countries and regions, one file
  each, every rule with its source, the day it was read, and the passports it is for
- Plans and race pages show them directly. A rule for Japanese passports is never shown for
  another one, a rule that ends before the trip is marked, and what nobody has checked says so
- Customs, airport security (outbound and return) and airline conditions are kept apart
- Danger levels are for the host town, not for the country
- Races in an area of danger level 2 are listed with a warning; no plan can be made for them and
  there are no booking links. From level 3 they leave the lists. Both follow from the travel data.
  New: Dubai, Abu Dhabi, Muscat and Petra Desert Marathon
- Values without a recorded source (sockets, tipping and some others) are marked as such
- The model gets the rules that fit the traveller; plans are made again when a rule changes
- `npm run travel` checks the data and lists what to read again
- Fix: text typed into the race search before the page was ready disappeared

## Unreleased — More races, and keeping them up to date (Phase 7D-2)

- 383 active races (271 before): more road and trail races, HYROX in Europe and the Americas,
  IRONMAN 70.3, and well-known independent triathlons
- 14 HYROX races that rested on third parties are confirmed on official pages
- A race can be listed before its country has travel facts. The page says they have not been checked
  and links the foreign ministry; time difference and distance are worked out from the place
- More fees, entry states and cut-off times, checked against the official pages
- `npm run races review` lists pages by urgency, `manual` writes what a person has to confirm,
  `seen` records that nothing has changed, `workload` estimates the hours

## Unreleased — More races, and their facts on the race page (Phase 7D-1)

- The directory grows from 54 to 271 active races: road marathons, IRONMAN full and 70.3, Challenge
  Family, UTMB World Series, HYROX, and races worth the trip for the place. 34 more countries and
  regions have travel facts
- Race pages show the date, entry, fee, course, climate and nearest airport from the race database,
  each with the day it was read and its source, without generating a plan
- Conditions for starting: what is known comes first. What nobody has checked is named in one line
  instead of a row of warnings, except where the race usually asks for it (a place to be earned,
  proof of health in France and Italy). What check-in usually asks for is said for every race
- Facts from third parties (70.3 and HYROX, whose sites refuse automated reading) are marked
- A name with "70.3" finds the 70.3 race and never the full distance of the same place
- Fix: for places just west of Greenwich (Ireland, Iceland, Portugal, most of the UK), the jet lag
  plan told people flying from Japan to shift the wrong way

## Unreleased — Race facts shown as they are (Phase 7E.1)

- The plan page shows the race's conditions for starting (qualification, licence, medical
  certificate, documents, mandatory kit, cut-off) straight from the race database, with the day
  each was read and its source, first in "check first" and apart from visa rules. They stay on the
  page even when the generated text leaves them out
- The confirmed date and entry status come from the database too. When the search found something
  else, both are shown and the reader is asked to check the official site; the database is never
  overwritten by the search
- A fact past its re-check day is shown as "check again", worked out on the day the page is opened
- The record is kept with the plan, so a shared plan never takes on facts that came later
- Race pages list the conditions for starting as well
- The evaluation judges what the page shows apart from what the text says
- The plan text lists, under "大会の参加条件", what to prepare for each confirmed condition, without
  repeating what the page already shows. Conditions nobody has confirmed are not searched for or
  written about: the page marks them and links the official site (searched lines had picked up
  another race's rules)
- A name that adds something to a listed race ("IRONMAN Vietnam 5150", "Berlin Marathon Inline
  Skating") no longer gets that race's record, so another event is never shown with its confirmed
  date and conditions
- When the API's spending limit is reached, the message says that no new plans can be made and when
  they can again, instead of "try again later"
- Long plans (UTMB) no longer stop half-way: the output ceiling is 24,000 tokens instead of 16,000

## Unreleased — Plans use the race database (Phase 7E)

- A plan for a listed race is written with what the race database confirmed: the date, the town,
  entry, qualification, licence and kit rules, each with the day it was read on the official page.
  Confirmed items need no new search, so the searches go to the rest of the plan
- What nobody has checked is passed on as "not checked", never as "not needed"; facts that are
  old or from a third party are marked for another look; disagreeing sources are both shown
- A race that has ended is told as ended, with its source
- A stored plan is no longer handed out once the race's record changes
- Races not in the database are planned exactly as before

## Unreleased — Race database (Phase 7C)

- One file per race in `data/races/`, with what stays the same, each year's edition and the entry
  requirements kept apart. Every date, entry state and requirement says where and when it was read,
  and "not checked" is never the same as "there is none". All 56 races moved over; their URLs,
  search, filters, map and plans work as before
- `npm run races`: checks the data, lists what to look up next, imports CSV or JSON after showing
  the difference, takes an import back, and finds dead links
- An import never replaces what an official page confirmed with something weaker or older, and
  writes nothing at all when one entry is wrong
- UTMB is shown as about 170 km, as on its own page; it said 171 km
- The race list shows the first 60 races and a button for 60 more, so it stays quick with a
  thousand races. All 54 open races still fit on the first screen, and every race page is in the
  sitemap

## Unreleased — Quality evaluation and cost control (Phase 7B)

### Spending limits

- New plans are limited for the whole app: 30 a day, 300 a month, 3 at once, besides 5 an hour per
  IP address. All can be changed with environment variables; 0 stops new plans
- The same conditions asked for at the same moment are generated once; the others wait for that plan
- When Redis cannot be reached no new plan is made. Before, every request was paid for and lost
- A generation is cut off after 240 seconds, retries included
- Cost, tokens and searches are recorded per day and month, without any detail about the reader

### Shared plans

- Links use random IDs. The old ones were a hash of the conditions, so anyone who knew the race,
  city and passport could work out the address. Old links still open until they expire
- Plans ask search engines not to list them; a plan that does not exist answers 404
- Security headers on every response

### Measuring quality

- `npm run eval`: twelve cases with answers checked on official pages, metrics, and a comparison of
  two runs. The paid part is a separate command that never runs on CI
- First baseline with the current prompt, twelve plans for $0.745: no wrong answers, three race dates
  left open, and the rules for qualifying missing from both races that have them
- The Berlin Marathon's official link follows its new name

## Unreleased — Accuracy fixes (Phase 7A)

### Wrong race data

- Checked every race's month, town and link against its official page. Corrected eight: IRONMAN
  France, Austria, Australia, Philippines (now Davao), Brazil and South Africa (now Mossel Bay),
  the Hong Kong Marathon and HYROX Singapore. Fixed six dead or moved official links
- The Nice world championship and IRONMAN Arizona are no longer held. Their pages stay and say so;
  they left the list, the map, the suggestions, the counts and the sitemap
- Taiwan's online arrival card is mandatory, not optional

### Contradictions and guesses

- The plan compares the town and month the search found with the directory. When they differ it
  says so, and hides the time difference, flight time and booking links that depend on the town
- Hotel and flight searches use the host town instead of the race's name
- CO2 cartridges: "put them in checked baggage" is gone. The plan explains that it depends on the
  country, airline and flight, that US airports allow neither, and what to use instead
- Dates that do not exist or have passed are never shown as the next race day; weekdays are
  calculated; a date that was not read on the race's own site is marked as one to confirm
- The race page from the directory is no longer replaced by the front page of the organiser's site

### Travel dates

- A departure date reached other people through the shared plan, and changing it had no effect. It
  is no longer part of the prompt or of what is stored; each reader's own date is applied on screen
- Impossible and past departure dates are rejected
- Cached plans made before these fixes are not reused; links to them still open

- Home, FAQ, About and README now describe what the app does, no more
- Unit tests 196 → 259, E2E 90 → 120

## Unreleased — Redesign

### Phase 1: design system

- `DESIGN.md` sets the rules; tokens live in `globals.css` and replace Tailwind's default
  palette, so an off-system class produces no CSS and fails a test
- Dark-only interface becomes light-only: forest, lime and off-white, Barlow Condensed for
  race names; no gradients, glow or glass
- One hand-drawn SVG icon set instead of emoji, shared button / field / toggle / card styles,
  new header, navigation and footer
- Smallest text 9px → 12px; filters expose their pressed state and the race search has a label
- The "suggest a race" link pointed to a mail address nobody owns; it now opens a GitHub issue
- Unit tests 135 → 158 (contrast of every text/background pair), axe raised to WCAG 2.2 AA

### Phase 2: homepage

- New first screen: headline beside a race photo, and the whole form (same six inputs, same
  validation) in one panel, so the main button is visible without scrolling on a laptop
- Upcoming races show a photo of the host city. Every photo is under the free Unsplash licence,
  its location was checked on the photo's page, and it is credited on the About page
- Three overlapping explanation sections merged into one; the slogan band became the reason
  the service exists
- Unit tests 158 → 162, E2E 60 → 64

### Phase 3: race directory

- Cards replaced by aligned rows, so month, place, distance, time difference and flight time can
  be compared down the list
- Search understands Japanese country and place names (ドイツ, ハワイ), hiragana, half-width kana
  and several words; the homepage suggestions use the same search
- New region filter; sport, region and month accept several values and show how many races each
  option would give
- Conditions live in the URL: they survive "back", can be shared, and the race page's
  breadcrumb returns to the same list
- Applied conditions are listed and can be dropped one by one; an empty result says which one to
  drop, and offers a plan for a race that is not in the directory
- Filters open in a modal sheet on phones
- Map: races in the same city no longer hide each other (Nice, Singapore); the map no longer
  covers the sticky header
- Sorting: soonest first (new default), closest to Japan, or January first
- Unit tests 162 → 176, E2E 64 → 74

### Phase 4: trip plan

- The result page and the sample are ordered overview, preparation, travel, on site. The first
  screen has days to the race, arrival date, time difference and the one thing to do next
- "Next step" comes from the timeline and the checklist, which now share their state. The race's
  entry deadline, when the plan found one, is part of the timeline
- Entry rules, goods at customs, equipment and insurance come first, each marked as a rule or a
  recommendation, and as unconfirmed when the text says so or has no source
- Sources show their address and whether they belong to a public body or the race organiser
- Contents beside the plan on desktop; fixed tabs and a contents sheet on phones. Links to a
  topic did nothing before, because their target had no box
- Fixed: entry rules for Japanese nationals and time differences from Japan were shown for every
  passport and departure country; closed topics were missing from the PDF; text about apps was
  dropped when the plan also listed them
- The photo behind the race name, which did not show that race, is gone
- Unit tests 176 → 195, E2E 74 → 86

### Phase 5: audit

- Fixed: on phones a failed plan looked as if nothing had happened, because the message was below
  the fold. It now takes the focus and scrolls into view
- Fixed: a lost connection showed the browser's English "Failed to fetch". It now says what to do
- Fixed: a finished plan was reported as failed when the browser could not store it
- Race name suggestions work as a combobox for screen readers and close when the focus moves on
- Shared images, app icons and favicon follow the design system
- Race page: duplicate summary, English taglines and the separate "official site" section removed;
  host city photo where there is one
- About page: price and distance examples without a source removed, icon grids became a plain list
- Larger tap targets, jet-lag plan text 12px → 14px, no sideways overflow at 320px
- README screenshots retaken
- Unit tests 195 → 196, E2E 86 → 90

## v0.4.3 — IRONMAN Vietnam (2026-12)

- IRONMAN Vietnam (Da Nang, first held in 2026) added, with entry rules and travel data for
  Vietnam: the race this project started from was missing from its own directory (56 races,
  26 countries)
- README: highlights, how the project is developed, corrected test counts

## v0.4.2 — URL copy that reports its result (2026-12)

- The copy button did nothing visible when the browser refused clipboard access (embedded
  browsers do). It now falls back to a selection-based copy, says whether it worked, and
  shows the URL in a field so it can be copied by hand
- E2E 56 → 60

## v0.4.1 — Storage outage handling (2026-12)

The production Redis database was deleted on the Upstash side, and every shared link
answered "not found". This release makes that kind of outage visible and survivable.

- Shared links tell "the store cannot be reached" (503, "try again later") apart from
  "this plan does not exist" (404); a failed read used to look exactly like a wrong URL
- Recent plans keep a full copy on the device (up to 5, in localStorage), so they open
  without the server; copies that fall off the list are deleted
- Vercel Cron calls `/api/health` daily, which pings Redis: regular traffic for the database,
  and an outage shows up in the logs within a day
- Unit tests 124 → 135, E2E 50 → 56

## v0.4.0 — Travel Intelligence & Redesign (2026-12)

### Product
- **Travel essentials** on race guides and result pages: time difference at race time
  (DST-aware), distance and direct-flight hours from Narita, entry rules for Japanese
  passports with official links, currency, plugs and voltage, emergency number, driving
  side, tipping — static data for 25 countries, shown with an "as of" date
- **Prep timeline** counted back from race day (stay, flights, insurance, entry, gear,
  carbo-loading, check-in, recovery); with a known race date each step gets a calendar date,
  past steps are dimmed and the next one is highlighted
- **Jet-lag plan**: direction (east = advance, west = delay), pre-departure bedtimes for up
  to three days, light exposure on arrival, and how far off the body clock still is at a
  06:00 start
- **Sample plan** at `/sample`: a real generated plan, viewable without spending a generation
- **Home redesign**: how it works, what you get with a live sample preview, upcoming races
  with time difference and flight hours, FAQ (+ FAQPage structured data)
- **Race guide redesign**: hero with an at-a-glance panel; race cards show time difference
- 11 races added (55 total): Sydney, Gold Coast, Valencia, Amsterdam, Seoul, Taipei,
  Singapore and Hong Kong marathons, Comrades, Western States 100, Lavaredo Ultra Trail
- SVG country flags (emoji flags render as two letters on Windows)
- Per-race OG images; web app manifest, app icons, dark theme-color
- Navigation visible on mobile, with a Sample link

### Quality
- Prerendered result page is hydration-safe: fixed time zone for the generated date,
  time-dependent parts computed after mount; E2E runs it with the browser in another zone
- E2E 34 → 50: home, sample, metadata routes, travel sections, no horizontal overflow on any
  page (caught a mobile overflow from implicit grid columns)
- Unit tests 99 → 124 (time zones and DST, distance, jet lag, timeline, flags)
- E2E no longer depends on Unsplash or the server's image optimizer: hero photos are
  answered with a pixel (they made `page.goto` wait 20 s+ under memory pressure);
  `npm run screenshots` keeps the real photos
- Flight-time estimate rounds up to the half hour (Seoul showed 2 h against a real ~2.5 h)
- Remaining light-mode class pairs removed (the site is dark-only); low-contrast labels raised

## v0.3.0 — Live Progress & E2E (2026-12)

### Product
- Generation progress is real: `/api/generate` streams NDJSON on a cache miss — the web
  searches the model runs, sources found, and each section as it starts — replacing the
  timer-driven progress bar. Researching → Organizing → Writing phases, 15 s heartbeat
  (cache hits still answer with plain JSON)
- Race cards link to their detail page (previously only reachable from the map)
- Contrast and accessible-name fixes found by axe; disabled map zoom button styled for dark

### Quality
- Playwright E2E: 34 tests on desktop + Pixel 7 against a production build, generation
  stubbed in the browser (no API key, no cost); axe WCAG 2.1 AA scan on every page
- Unit tests 80 → 99 (stream progress, NDJSON reader, client, error mapping)
- ESLint 8 (EOL) → 9 flat config, replacing the deprecated `next lint`; vitest 4.1.12;
  full `npm audit` (dev included) reports 0 vulnerabilities
- `npm run screenshots` regenerates the README images; CI gains an E2E job

## v0.2.0 — Security & Platform Update (2026-12)

### Security
- Model-generated URLs (sources, race website) are restricted to http(s) at generation and
  at render time, closing a stored-XSS path through prompt-injected `javascript:` links
- Per-IP rate limit (5/hour) on uncached generations via `@upstash/ratelimit`
- Briefing IDs validated before reaching storage (path traversal on the filesystem backend)
- User input marked as data in the prompt; request body validated at the route boundary
- Next.js 14.2 → 15.5.29 and React 18 → 19, clearing 25 Next.js advisories (3 critical)

### Generation
- Claude Haiku 4.5 → Haiku 5.5 (about 1/10 the token price), with explicit `effort`
- `pause_turn` from long web-search turns is resumed instead of failing as broken JSON
- `refusal` and `max_tokens` surface as typed errors and are never cached
- Today's date is passed to the model, so "next upcoming race date" resolves to the right year
- Output JSON is validated and normalized; one bad field no longer breaks the page
- App cards now render: the prompt requests `apps.items`

### Quality
- Tests 30 → 80, including the generation loop against a fake Anthropic client
- Shared `SourceChips` component replaces two copies of the source-link markup
- Map refits its bounds when the filtered set changes, not only its size
- World map migrated from react-simple-maps to Leaflet (zoom controls, pinch zoom)

## v0.1.0 — Initial Public Release (2026-05)

### Features
- 9-section overseas race trip plan generation via Claude Haiku 4.5 + web_search tool
- 44-race directory (IRONMAN Full Distance, World Marathon Majors, UTMB Mont-Blanc, HYROX Singapore) with SSG pages
- Sport-specific checklist (45+ items, localStorage persistence)
- PDF export via print stylesheet
- Share bar (X / LINE / clipboard)
- Browse history (last 5 plans)
- Race autocomplete in input form
- Dynamic OGP image generation (Edge runtime)
- sitemap.xml / robots.txt for SEO

### Architecture
- SHA-256-based filesystem cache to skip duplicate API calls
- Prompt caching for the system prompt
- `web_search` tool capped at `max_uses: 5`
- Automatic retry (`maxRetries: 5`) for Anthropic 529 overloaded errors
- Robust JSON extraction with balanced-brace tracking
- Auto-strip of `<cite>` tags injected by web search

### Quality
- Strict TypeScript across `app/`, `components/`, `lib/`
- 30 unit tests covering cache key, race data integrity, prompt construction
- GitHub Actions CI: typecheck + lint + build + tests

### Brand
- Originally "RaceReady" → renamed to **KomeBound**
  - "Kome" (米) = Japanese rice + carbo-loading + JP identity
  - "Bound" = heading toward the race

### Deployed
- https://komebound.vercel.app

# Changelog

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

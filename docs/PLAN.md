# Hilltally — Product & Technical Plan

_Last revised: 2026-12-02 · Current Congress: 119th, 2nd session_

This document covers the five pre-build steps: requirements review, technical
challenges, architecture + schema, design system, and roadmap. It is the source
of truth for decisions; update it when a decision changes.

---

## 1. Requirements review

Hilltally is a nonpartisan, bilingual (EN/ES) civic information product. Three
principles override every feature decision:

1. **Official data first, and say where it came from.** Every datum carries a
   source, a source kind (`official` · `community` · `ai` · `sample`) and a
   fetched-at timestamp, and the UI shows all three.
2. **Never fabricate.** If data is missing we say "not available" — we never
   fill gaps with plausible-looking values. Sample data uses fictional people and
   fictional bill numbers and is visibly labelled everywhere it appears.
3. **Spanish is a first-class citizen, not a UI skin.** Civic content (explainers,
   bill summaries, vote questions) must be readable in Spanish, not only chrome.

The north-star flow (§8 of the brief): ZIP → my representatives → what Congress
is doing → understand one bill in < 2 min → how my reps voted → follow it →
get notified.

## 2. Technical challenges & API limitations (verified 2026-12-02)

| Topic | Finding | Decision |
|---|---|---|
| **ProPublica Congress API** | Shut down (no new keys since 2024; service retired). | Not used. |
| **Google Civic Information API** | Representatives endpoint was turned down in 2025. | Not used. |
| **Congress.gov API v3** | Works (api.data.gov key, 5,000 req/hr). Bills, actions, summaries, cosponsors, committees, related bills, members, and **House roll-call votes** (`/house-vote`, incl. per-member positions). `DEMO_KEY` hits rate limits after a handful of calls. | Primary source. Requires `CONGRESS_GOV_API_KEY`. Server-side only; responses cached with `revalidate`. |
| **Senate votes** | Not in Congress.gov API. senate.gov publishes XML: `roll_call_lists/vote_menu_{congress}_{session}.xml` and per-vote XML with member positions. Senators keyed by **LIS id**, not bioguide id. | Parse XML server-side. Map LIS→bioguide via the congress-legislators dataset. |
| **Contact info, social media, LIS ids** | Not fully in Congress.gov. The `unitedstates/congress-legislators` dataset (public domain, community-maintained) has them. | Use it, labelled **community-maintained**, distinct from official. |
| **ZIP → district** | No free official ZIP API. ZIPs are postal routes, not areas; ~1 in 6 ZIPs spans more than one district. | (a) **Street address** → Census Geocoder (`vintage=ACS2025_Current` returns **119th** districts — the `Current_Current` vintage already returns 120th districts, which would be wrong for sitting members after 2025–26 mid-decade redistricting). (b) **ZIP** → Census ZCTA↔CD119 relationship file, imported once by `scripts/build-zip-crosswalk.mjs`. When a ZIP spans districts we show every candidate and ask for an address. |
| **Plain-language & Spanish summaries** | CRS summaries are official but English-only, and not every bill has one yet. | Phase 4: Claude generates plain-English + Spanish explanations **grounded only on CRS summary + bill text**, stored with model, prompt version, and source hash; always labelled "AI-generated" next to the official summary. Never shown without the official text alongside. |
| **Vote semantics** | Most roll calls are procedural (motions to proceed, cloture, rules, tabling, amendments). | Classify each vote (`procedural` · `amendment` · `passage` · `cloture` · `nomination` · `other`) from its question text; badge it on every vote, and the voting-record chart groups by class. Never label a procedural "Yea" as support for the bill. |
| **Rate limits / freshness** | 5k/hr Congress.gov; senate.gov unthrottled but slow. | Next.js fetch cache (`revalidate` 15 min–24 h by resource). Phase 3 adds a scheduled ingest into Postgres so pages read our DB, not upstream. |

## 3. Architecture

```
Browser ──▶ Next.js 16 (App Router, RSC, Vercel)
              │  src/app/(app)/*        pages (server components by default)
              │  src/app/api/*          route handlers (saved items, lookup)
              │  src/proxy.ts           Supabase session refresh
              ▼
          src/lib/data/  ◀── one interface, `CivicData`
              ├── congress-gov.ts   Congress.gov v3 (bills, members, House votes)
              ├── senate.ts         senate.gov roll-call XML
              ├── legislators.ts    congress-legislators (contact, social, LIS ids)
              ├── geocode.ts        Census geocoder + ZIP crosswalk
              ├── sample.ts         fictional, clearly-labelled sample data
              └── index.ts          picks live vs sample per env, wraps in Sourced<T>
          src/i18n/              typed EN/ES dictionaries + cookie locale
          Supabase (Postgres + Auth)  profiles, follows, notifications, AI explanations, ingest cache
```

- **Live vs sample mode.** `CONGRESS_GOV_API_KEY` set → live data. Unset → sample
  provider, and a persistent banner says "Sample data — not real legislation".
  The modes never mix on one page.
- **`Sourced<T>`** = `{ data, source: { name, url, kind }, fetchedAt }`. Components
  render `<SourceNote>` from it, so provenance can't be forgotten.
- **Locale.** Cookie `hilltally-locale` (1 year), read in the root layout and passed
  down; signed-in users also persist it to `profiles.locale`. Chosen over `/es/…`
  URL prefixes for MVP simplicity; switching to prefixed routes later is a
  contained change in `src/i18n`. Because every page reads that cookie, Next.js
  Cache Components (PPR) is turned off and upstream data is cached per `fetch`
  with `next.revalidate` (15 min for lists, 30 min–24 h for details). Moving the
  locale into the URL would let us re-enable it.
- **Saved items** work signed-out (localStorage) and sync to Supabase on sign-in.

### Database schema

See `supabase/migrations/0001_init.sql` for the exact DDL with RLS. Summary:

| Table | Purpose |
|---|---|
| `profiles` | 1:1 with `auth.users`; `locale`, `zip`, `state`, `district`, notification prefs |
| `follows` | user follows a `bill` / `member` / `topic` (`entity_type`, `entity_id`) — unique per user |
| `notifications` | per-user feed rows (`kind`, `entity`, `payload jsonb`, `read_at`) |
| `bill_explanations` | AI explanations: `bill_id`, `locale`, `body`, `model`, `prompt_version`, `source_hash`, `reviewed_at` |
| `zip_districts` | ZCTA → (state, district, land-area share) crosswalk |
| `ingest_runs` | audit of each upstream sync (source, started/finished, rows, error) |
| `bill_snapshots` | latest known status per bill, to detect changes → notifications |

RLS: users read/write only their own `profiles`, `follows`, `notifications`.
`bill_explanations`, `zip_districts`, `bill_snapshots` are world-readable,
service-role writable.

## 4. Design system

- **Feel:** editorial + fintech. Neutral warm-gray canvas, charcoal ink, one deep
  navy accent. Red/blue appear **only** to encode party, and only as small dots
  or thin bars — never as backgrounds or for winners/losers.
- **Type:** Geist Sans for UI, Geist Mono for bill numbers / counts. Display
  headings tight-tracked; body 15–16 px, 1.6 line height.
- **Color tokens** (`globals.css`): `--background` warm off-white,
  `--foreground` charcoal, `--primary` navy, plus semantic tokens
  `--party-d`, `--party-r`, `--party-i` (muted), `--yes`, `--no`, `--nv`
  (vote outcomes use teal/amber/gray — not party colors, so a "No" never
  reads as "Republican").
- **Status colors** for the bill pipeline are a single navy ramp (progress),
  not traffic lights — "failed" is not "bad".
- **Components:** shadcn/ui (Base UI) primitives + Hilltally pieces:
  `SourceNote`, `DataBadge` (Official / Community / AI / Sample),
  `BillStatusTrack`, `VoteBar`, `VoteKindBadge`, `PartyDot`, `EmptyState`.
- **Motion:** 150–200 ms ease-out on hover/press; respects `prefers-reduced-motion`.
- **Accessibility:** WCAG AA contrast, visible focus rings, every chart has a text
  equivalent, `lang` attribute follows the locale.

## 5. Roadmap

| Phase | Scope | Status |
|---|---|---|
| **1 Foundation** | Next.js + TS + Tailwind + shadcn, Supabase clients/auth/proxy, schema, design tokens, responsive shell (sidebar, top bar, mobile tab bar), EN/ES infrastructure | ✅ this commit |
| **2 Core civic data** | Congress.gov client, address/ZIP lookup, representative profiles, legislation list + filters, bill detail with timeline | ✅ first pass this commit (ZIP crosswalk needs one import run) |
| **3 Accountability** | House + Senate vote lists & detail, vote classification, member voting record + chart | ✅ first pass this commit; scheduled ingest into Postgres next |
| **4 Intelligence & personalization** | Claude-grounded plain-language + Spanish bill explanations (on-demand, stored per source version, `src/lib/ai/`) · personalized dashboard, follows, change detection → notifications (email digest) | Explanations ✅ (untested against the live API) · rest next |
| **5 Education** | Learn library (6 explainers ship now, EN/ES), interactive "how a bill becomes law", guided paths for first-time voters | Library ✅, interactives next |

# Hilltally

A nonpartisan, bilingual (EN/ES) guide to Congress: find your representatives, follow legislation, and see how they vote — with every fact traced to its source.

Product decisions, API research, architecture, schema, design system and roadmap: **[docs/PLAN.md](docs/PLAN.md)**.

## Run it

```bash
npm install
npm run dev -- --port 3010
```

With no environment variables, Hilltally runs on **clearly labelled, fictional sample data** so you can explore every screen.

### Real congressional data

1. Get a free key at <https://api.congress.gov/sign-up/>.
2. `cp .env.example .env.local` and set `CONGRESS_GOV_API_KEY`.
3. ZIP-code lookup needs a one-time import of the Census ZIP↔district file (~6 MB download from census.gov):

   ```bash
   npm run data:zip
   ```

   Street-address lookup works without it (Census Geocoder).

### Accounts (optional)

Create a Supabase project, apply `supabase/migrations/0001_init.sql`, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and add `http://localhost:3010/auth/callback` to the allowed redirect URLs. Without Supabase, followed items are kept in the browser.

## Data sources

| Data | Source | Label in UI |
|---|---|---|
| Bills, actions, CRS summaries, members, House votes | Congress.gov API (Library of Congress) | Official |
| Senate votes | senate.gov roll-call XML | Official |
| Address → district | U.S. Census Geocoder (119th Congress districts) | Official |
| ZIP → district | Census ZCTA↔CD119 relationship file | Official |
| Contact forms, social accounts, committee rosters, Senate id crosswalk | @unitedstates/congress-legislators | Community-maintained |
| Plain-language bill explanations | Planned (Phase 4): AI, grounded on CRS summary + bill text | AI-generated |

## Layout

```
src/app/            routes (overview, representatives, legislation, votes, explore, learn, saved, login)
src/lib/data/       data facade (index.ts) + one module per upstream source + sample data
src/lib/civic.ts    pure helpers: bill stages, vote classification, party/state normalization
src/i18n/           typed EN/ES dictionaries, cookie-persisted locale
src/content/        "Learn" explainers, written in both languages
src/components/     shell (nav) and civic UI (source badges, vote bars, stage timeline, charts)
supabase/           database schema + RLS
```

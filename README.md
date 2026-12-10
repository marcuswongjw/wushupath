# WushuPath

Singapore Wushu results, athlete profiles and training logbooks — sibling platform to [SailorPath](https://sailorpath.com).

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind v4 · Supabase (Auth + Postgres) · Drizzle ORM

## Status

Clickable prototype backed by sample data in `src/lib/sample-data.ts` (names and scores are illustrative, not real results). The database schema and RLS policies are ready but pages don't query the database yet.

| Route | Page |
| --- | --- |
| `/` | Home: search, featured profile, recent scorecards, school medal tally, role cards |
| `/competitions` | Competitions grouped by year |
| `/competitions/[slug]?event=…` | Scorecard with A/B/C breakdown (bookmarkable event selection) |
| `/athletes?q=…` | Athlete directory (English, 中文, or school search) |
| `/athletes/[handle]` | Profile: PBs, progression chart, competition record, claim CTA |
| `/how-scoring-works` | Plain-English guide to IWUF & NSG Taolu A/B/C scoring |
| `/calendar` | Singapore Wushu annual competition calendar |
| `/login` | Sign-in / profile claim entry (Supabase Auth ready) |

## Local setup

```bash
cp .env.example .env.local   # fill in Supabase URL/keys + pooler DATABASE_URL
npm install
npm run dev
```

## Database

```bash
npm run db:generate   # create SQL migration from src/db/schema.ts
npm run db:push       # apply to Supabase
# then run supabase/rls.sql in the Supabase SQL editor
```

### Schema overview

```
competitions 1─* events *─1 disciplines
events 1─* results *─1 athletes *─1 schools_clubs
results: score_a (≤5.000) · score_b (≤3.000) · score_c (≤2.000) · deduction · final_score
         + raw_athlete_name / raw_school_name kept from the PDF for audit and dedup
profiles (auth.users) ─ profile_claims ─ athletes
profiles ─ family_connections (parent) / coach_squad_members (coach) ─ athletes
athletes 1─* logbook_entries (readiness, Nandu checklist jsonb, video link, sharing flags)
```

## Brand

Tokens live in `tokens/wushupath.tokens.css`: Ink `#1C2B2D`, Vermilion `#C83226` (CTA / seal), Jade `#2E6F65` (verified / progress), on the shared *Path canvas `#F7F4EF` and card `#FFFCF8`. Montserrat for display, Inter for UI with tabular numbers for scores, Noto Sans SC for Chinese.

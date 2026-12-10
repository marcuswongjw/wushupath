# WushuPath

Singapore Wushu results, athlete profiles and training logbooks — sibling platform to [SailorPath](https://sailorpath.com).

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind v4 · Supabase (Auth + Postgres) · Drizzle ORM

## Status

Live production web application backed by Supabase Postgres (NSG, Pesta Sukan, and Singapore National Wushu Championships results), Row-Level Security, and Google/Email authentication. Sample data in `src/lib/sample-data.ts` is disabled in production and only used when `NEXT_PUBLIC_DEMO_MODE=true`.

| Route | Page |
| --- | --- |
| `/` | Home: search, featured profile, recent scorecards, club medal tally, role cards |
| `/competitions` | Competitions grouped by year |
| `/competitions/[slug]?event=…` | Scorecard with A/B/C breakdown, rules, division & gender filters |
| `/athletes?q=…&page=…` | Paginated athlete directory (English, 中文, or school search) |
| `/athletes/[handle]` | Profile: PBs, discipline pathway, chronological score timeline, claim & edit CTA |
| `/clubs` & `/clubs/[slug]` | Schools & clubs directory, rosters with years represented, group results & coaches |
| `/guide` & `/how-scoring-works` | Singapore Wushu pathway guide & IWUF/NSG Taolu A/B/C scoring |
| `/calendar` | Singapore Wushu annual competition calendar |
| `/parent` & `/coach` | Private parent & coach workspaces (training logbooks, benchmarks, debriefs) |
| `/admin` | Superadmin claim review queue (transactional approve/revoke) |
| `/privacy` | Data sources, logbook privacy model & correction requests |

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
# then apply supabase/rls.sql, supabase/auth-trigger.sql,
# supabase/claim-transition.sql, and supabase/aggregates.sql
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

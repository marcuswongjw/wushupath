-- WushuPath Row-Level Security policies.
-- Run AFTER the Drizzle-generated table migration (npm run db:generate && npm run db:push).
-- Model: public competition records are readable by everyone; private workspace
-- data (logbooks, claims, family links, squads) is visible only to the people
-- connected to that athlete. Writes to public records and relationship approvals
-- go through the server (service role / transactional RPC) after admin review,
-- never directly from the browser.

-- Helper: is the current user a superadmin?
create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'superadmin');
$$;

-- Helper: is the current user connected to this athlete (claimed owner, approved parent, or approved coach)?
create or replace function public.can_view_athlete_private(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from athletes where id = target and claimed_by_user_id = auth.uid())
      or exists (select 1 from family_connections where athlete_id = target and parent_user_id = auth.uid() and status = 'approved')
      or exists (select 1 from coach_squad_members where athlete_id = target and coach_user_id = auth.uid());
$$;

alter table profiles            enable row level security;
alter table schools_clubs       enable row level security;
alter table disciplines         enable row level security;
alter table athletes            enable row level security;
alter table competitions        enable row level security;
alter table events              enable row level security;
alter table results             enable row level security;
alter table profile_claims      enable row level security;
alter table logbook_entries     enable row level security;
alter table family_connections  enable row level security;
alter table coach_squad_members enable row level security;

-- Public records: read-only for anon + authenticated
drop policy if exists "public read" on schools_clubs;
create policy "public read" on schools_clubs for select using (true);

drop policy if exists "public read" on disciplines;
create policy "public read" on disciplines for select using (true);

drop policy if exists "public read" on athletes;
create policy "public read" on athletes for select using (true);

drop policy if exists "public read" on competitions;
create policy "public read" on competitions for select using (true);

drop policy if exists "public read" on events;
create policy "public read" on events for select using (true);

drop policy if exists "public read" on results;
create policy "public read" on results for select using (true);

-- Profiles: users see and edit their own row (role changes stay server-side)
drop policy if exists "own profile read" on profiles;
create policy "own profile read" on profiles for select using (id = auth.uid() or is_superadmin());

drop policy if exists "own profile update" on profiles;
create policy "own profile update" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

-- Profile claims: requester can create and see their own; admins review
drop policy if exists "claim insert" on profile_claims;
create policy "claim insert" on profile_claims for insert with check (requester_user_id = auth.uid() and status = 'pending');

drop policy if exists "claim read" on profile_claims;
create policy "claim read" on profile_claims for select using (requester_user_id = auth.uid() or is_superadmin());

drop policy if exists "claim review" on profile_claims;
create policy "claim review" on profile_claims for update using (is_superadmin());

-- Family connections: read own or admin; creation/approval is server/admin-only via approved claims
drop policy if exists "family insert" on family_connections;
drop policy if exists "family read" on family_connections;
create policy "family read" on family_connections for select using (parent_user_id = auth.uid() or is_superadmin());

drop policy if exists "family review" on family_connections;
create policy "family review" on family_connections for update using (is_superadmin());

-- Coach squads: coaches can read or unlink their own approved roster;
-- creating coach-athlete links is server/admin-only via approved claims.
drop policy if exists "squad own" on coach_squad_members;
drop policy if exists "squad read" on coach_squad_members;
create policy "squad read" on coach_squad_members for select
  using (coach_user_id = auth.uid() or is_superadmin());

drop policy if exists "squad delete" on coach_squad_members;
create policy "squad delete" on coach_squad_members for delete
  using (coach_user_id = auth.uid() or is_superadmin());

-- Logbook:
--   * Author can always read/edit/delete their own entry.
--   * Claimed athlete & approved parents can read an entry only when `is_shared_with_parent = true`
--     (so a coach's "Coach-only" note with is_shared_with_parent = false stays strictly private to the coach).
--   * Approved coaches can read an entry only when `is_shared_with_coach = true`.
drop policy if exists "logbook read" on logbook_entries;
create policy "logbook read" on logbook_entries for select using (
  author_user_id = auth.uid()
  or (
    is_shared_with_parent
    and (
      exists (select 1 from athletes a where a.id = logbook_entries.athlete_id and a.claimed_by_user_id = auth.uid())
      or exists (select 1 from family_connections f where f.athlete_id = logbook_entries.athlete_id and f.parent_user_id = auth.uid() and f.status = 'approved')
    )
  )
  or (
    is_shared_with_coach
    and exists (select 1 from coach_squad_members c where c.athlete_id = logbook_entries.athlete_id and c.coach_user_id = auth.uid())
  )
);

drop policy if exists "logbook write" on logbook_entries;
create policy "logbook write" on logbook_entries for insert with check (author_user_id = auth.uid() and can_view_athlete_private(athlete_id));

drop policy if exists "logbook edit" on logbook_entries;
create policy "logbook edit" on logbook_entries for update using (author_user_id = auth.uid());

drop policy if exists "logbook delete" on logbook_entries;
create policy "logbook delete" on logbook_entries for delete using (author_user_id = auth.uid());

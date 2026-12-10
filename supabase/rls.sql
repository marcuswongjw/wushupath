-- WushuPath Row-Level Security policies.
-- Run AFTER the Drizzle-generated table migration (npm run db:generate && npm run db:push).
-- Model: public competition records are readable by everyone; private workspace
-- data (logbooks, claims, family links, squads) is visible only to the people
-- connected to that athlete. Writes to public records go through the server
-- (service role / Drizzle) after admin review, never directly from the browser.

-- Helper: is the current user a superadmin?
create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'superadmin');
$$;

-- Helper: is the current user connected to this athlete (claimed owner, approved parent, or coach)?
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
create policy "public read" on schools_clubs for select using (true);
create policy "public read" on disciplines   for select using (true);
create policy "public read" on athletes      for select using (true);
create policy "public read" on competitions  for select using (true);
create policy "public read" on events        for select using (true);
create policy "public read" on results       for select using (true);

-- Profiles: users see and edit their own row (role changes stay server-side)
create policy "own profile read"   on profiles for select using (id = auth.uid() or is_superadmin());
create policy "own profile update" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

-- Profile claims: requester can create and see their own; admins review
create policy "claim insert" on profile_claims for insert with check (requester_user_id = auth.uid() and status = 'pending');
create policy "claim read"   on profile_claims for select using (requester_user_id = auth.uid() or is_superadmin());
create policy "claim review" on profile_claims for update using (is_superadmin());

-- Family connections: parent requests; admin approves
create policy "family insert" on family_connections for insert with check (parent_user_id = auth.uid() and status = 'pending');
create policy "family read"   on family_connections for select using (parent_user_id = auth.uid() or is_superadmin());
create policy "family review" on family_connections for update using (is_superadmin());

-- Coach squads: coach manages own roster
create policy "squad own" on coach_squad_members for all
  using (coach_user_id = auth.uid() or is_superadmin())
  with check (coach_user_id = auth.uid() or is_superadmin());

-- Logbook: author always; claimed athlete always; parent/coach only when shared
create policy "logbook read" on logbook_entries for select using (
  author_user_id = auth.uid()
  or exists (select 1 from athletes a where a.id = athlete_id and a.claimed_by_user_id = auth.uid())
  or (is_shared_with_parent and exists (select 1 from family_connections f where f.athlete_id = logbook_entries.athlete_id and f.parent_user_id = auth.uid() and f.status = 'approved'))
  or (is_shared_with_coach  and exists (select 1 from coach_squad_members c where c.athlete_id = logbook_entries.athlete_id and c.coach_user_id = auth.uid()))
);
create policy "logbook write" on logbook_entries for insert with check (author_user_id = auth.uid() and can_view_athlete_private(athlete_id));
create policy "logbook edit"  on logbook_entries for update using (author_user_id = auth.uid());
create policy "logbook delete" on logbook_entries for delete using (author_user_id = auth.uid());

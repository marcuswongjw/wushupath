-- Tier 3 Admin Operations:
-- 1) admin_audit_logs table + superadmin-only RLS
-- 2) get_admin_data_health() RPC for automated data-hygiene checks

create table if not exists public.admin_audit_logs (
  id uuid default gen_random_uuid() primary key,
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text not null,
  target_id text,
  summary text not null,
  metadata jsonb,
  created_at timestamptz default now() not null
);

create index if not exists admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "audit admin read" on public.admin_audit_logs;
create policy "audit admin read" on public.admin_audit_logs
  for select using (is_superadmin());

-- Automated Data Health Checks RPC
create or replace function public.get_admin_data_health()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dup_athletes jsonb;
  v_missing_school_count int := 0;
  v_missing_school_samples jsonb;
  v_empty_events jsonb;
  v_unused_clubs jsonb;
  v_comps_missing_source jsonb;
begin
  -- 1. Likely duplicate athletes (same lowercased full_name across >1 athlete row)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_dup_athletes
    from (
      select
        lower(trim(full_name)) as normalized_name,
        count(*)::int as copies,
        jsonb_agg(
          jsonb_build_object(
            'id', id,
            'handle', handle,
            'fullName', full_name,
            'chineseName', chinese_name
          )
          order by created_at asc
        ) as profiles
      from athletes
      where full_name !~* '\b(jnrb|jnrg|snrb|snrg|primary school|secondary school|high school|junior college|girls'' school|boys'' school|public school|institution)\b'
      group by lower(trim(full_name))
      having count(*) > 1
      order by count(*) desc, lower(trim(full_name)) asc
      limit 30
    ) t;

  -- 2. Results missing school_club_id
  select count(*)::int into v_missing_school_count
    from results
   where school_club_id is null;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_missing_school_samples
    from (
      select
        r.id,
        r.raw_school_name as "rawSchoolName",
        a.full_name as "athleteName",
        a.handle as "athleteHandle",
        e.name as "eventName",
        c.name as "competitionName"
      from results r
      join athletes a on a.id = r.athlete_id
      join events e on e.id = r.event_id
      join competitions c on c.id = e.competition_id
      where r.school_club_id is null
      order by c.year desc, a.full_name asc
      limit 20
    ) t;

  -- 3. Events with 0 results
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_empty_events
    from (
      select
        e.id,
        e.name,
        e.division,
        c.name as "competitionName",
        c.slug as "competitionSlug"
      from events e
      join competitions c on c.id = e.competition_id
      left join results r on r.event_id = e.id
      group by e.id, e.name, e.division, c.name, c.slug
      having count(r.id) = 0
      limit 25
    ) t;

  -- 4. Unused schools/clubs (0 results and 0 current athletes)
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_unused_clubs
    from (
      select sc.id, sc.slug, sc.name
      from schools_clubs sc
      left join results r on r.school_club_id = sc.id
      left join athletes a on a.current_school_club_id = sc.id
      group by sc.id, sc.slug, sc.name
      having count(r.id) = 0 and count(a.id) = 0
      order by sc.name asc
      limit 25
    ) t;

  -- 5. Competitions missing source_url
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_comps_missing_source
    from (
      select id, slug, name, year, status
      from competitions
      where source_url is null or trim(source_url) = ''
      order by year desc, name asc
    ) t;

  return jsonb_build_object(
    'duplicateAthletes', v_dup_athletes,
    'missingSchoolCount', v_missing_school_count,
    'missingSchoolSamples', v_missing_school_samples,
    'emptyEvents', v_empty_events,
    'unusedClubs', v_unused_clubs,
    'competitionsMissingSource', v_comps_missing_source
  );
end;
$$;

revoke all on function public.get_admin_data_health() from public;
revoke all on function public.get_admin_data_health() from anon;
revoke all on function public.get_admin_data_health() from authenticated;
grant execute on function public.get_admin_data_health() to service_role;

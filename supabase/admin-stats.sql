-- Complete Site Stats RPC for /admin dashboard (no PostgREST row-limit truncation).

create or replace function public.get_admin_site_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_totals jsonb;
  v_growth jsonb;
  v_users_by_role jsonb;
  v_competitions jsonb;
  v_top_clubs jsonb;
begin
  select jsonb_build_object(
    'competitions', (select count(*)::int from competitions),
    'events', (select count(*)::int from events),
    'results', (select count(*)::int from results),
    'athletes', (select count(*)::int from athletes),
    'clubs', (select count(*)::int from schools_clubs),
    'disciplines', (select count(*)::int from disciplines),
    'users', (select count(*)::int from profiles),
    'claimedAthletes', (select count(*)::int from athletes where claimed_by_user_id is not null),
    'approvedParentLinks', (select count(*)::int from family_connections where status = 'approved'),
    'coachSquadLinks', (select count(*)::int from coach_squad_members),
    'logbookEntries', (select count(*)::int from logbook_entries),
    'claimsPending', (select count(*)::int from profile_claims where status = 'pending'),
    'claimsApproved', (select count(*)::int from profile_claims where status = 'approved'),
    'claimsRejected', (select count(*)::int from profile_claims where status = 'rejected'),
    'correctionsOpen', (select count(*)::int from correction_requests where status = 'open'),
    'correctionsResolved', (select count(*)::int from correction_requests where status = 'resolved')
  ) into v_totals;

  select jsonb_build_object(
    'users7d', (select count(*)::int from profiles where created_at >= now() - interval '7 days'),
    'users30d', (select count(*)::int from profiles where created_at >= now() - interval '30 days'),
    'claims7d', (select count(*)::int from profile_claims where created_at >= now() - interval '7 days'),
    'claims30d', (select count(*)::int from profile_claims where created_at >= now() - interval '30 days'),
    'logbooks7d', (select count(*)::int from logbook_entries where created_at >= now() - interval '7 days'),
    'logbooks30d', (select count(*)::int from logbook_entries where created_at >= now() - interval '30 days'),
    'corrections30d', (select count(*)::int from correction_requests where created_at >= now() - interval '30 days')
  ) into v_growth;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_users_by_role
    from (
      select role::text as role, count(*)::int as count
      from profiles
      group by role
      order by count(*) desc
    ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_competitions
    from (
      select
        c.slug,
        c.name,
        c.year,
        c.status::text as status,
        count(distinct e.id)::int as "eventCount",
        count(r.id)::int as "resultCount",
        count(distinct r.athlete_id)::int as "athleteCount"
      from competitions c
      left join events e on e.competition_id = c.id
      left join results r on r.event_id = e.id
      group by c.id, c.slug, c.name, c.year, c.status, c.start_date
      order by c.start_date desc
    ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_top_clubs
    from (
      select
        sc.slug,
        sc.name,
        count(r.id)::int as "resultCount",
        count(distinct r.athlete_id)::int as "athleteCount",
        count(*) filter (where r.medal = 'gold')::int as gold,
        count(*) filter (where r.medal = 'silver')::int as silver,
        count(*) filter (where r.medal = 'bronze')::int as bronze
      from schools_clubs sc
      join results r on r.school_club_id = sc.id
      group by sc.id, sc.slug, sc.name
      order by count(r.id) desc
      limit 10
    ) t;

  return jsonb_build_object(
    'totals', v_totals,
    'growth', v_growth,
    'usersByRole', v_users_by_role,
    'competitions', v_competitions,
    'topClubs', v_top_clubs
  );
end;
$$;

revoke all on function public.get_admin_site_stats() from public;
revoke all on function public.get_admin_site_stats() from anon;
revoke all on function public.get_admin_site_stats() from authenticated;
grant execute on function public.get_admin_site_stats() to service_role;

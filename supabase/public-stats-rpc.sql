-- Public RPC to compute complete school & club standings across all results,
-- optionally filtered by year or individual competition slug.

create or replace function public.get_public_org_standings(
  p_year int default null,
  p_competition_slug text default null
)
returns table (
  slug text,
  name text,
  org_type text,
  entries int,
  athlete_count int,
  gold int,
  silver int,
  bronze int,
  total_medals int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    sc.slug,
    sc.name,
    sc.org_type::text as org_type,
    count(r.id)::int as entries,
    count(distinct r.athlete_id)::int as athlete_count,
    count(*) filter (where r.medal = 'gold')::int as gold,
    count(*) filter (where r.medal = 'silver')::int as silver,
    count(*) filter (where r.medal = 'bronze')::int as bronze,
    count(*) filter (where r.medal in ('gold', 'silver', 'bronze'))::int as total_medals
  from schools_clubs sc
  join results r on r.school_club_id = sc.id
  join events e on e.id = r.event_id
  join competitions c on c.id = e.competition_id
  where (p_competition_slug is null or c.slug = p_competition_slug)
    and (p_competition_slug is not null or p_year is null or c.year = p_year)
  group by sc.id, sc.slug, sc.name, sc.org_type
  order by
    count(*) filter (where r.medal = 'gold') desc,
    count(*) filter (where r.medal = 'silver') desc,
    count(*) filter (where r.medal = 'bronze') desc,
    count(r.id) desc,
    sc.name asc;
$$;

grant execute on function public.get_public_org_standings(int, text) to anon, authenticated;

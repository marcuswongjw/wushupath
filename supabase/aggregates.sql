-- Database aggregate views so medal counts are complete and identical
-- across the homepage, athlete directory, athlete profiles, and club pages
-- (never truncated by PostgREST row limits).

create or replace view public.v_athlete_medal_stats
with (security_invoker = true) as
select
  a.id as athlete_id,
  a.handle,
  a.full_name,
  a.chinese_name,
  sc.slug as school_slug,
  sc.name as school_name,
  sc.org_type as school_org_type,
  count(r.id)::int as starts,
  count(*) filter (where r.medal = 'gold')::int as gold,
  count(*) filter (where r.medal = 'silver')::int as silver,
  count(*) filter (where r.medal = 'bronze')::int as bronze,
  count(*) filter (where r.medal in ('gold', 'silver', 'bronze'))::int as total_medals,
  max(r.final_score) as best_score,
  (
    select d2.name
    from results r2
    join events e2 on e2.id = r2.event_id
    join disciplines d2 on d2.id = e2.discipline_id
    where r2.athlete_id = a.id
      and d2.category <> 'group'
      and r2.final_score is not null
    order by r2.final_score desc
    limit 1
  ) as top_discipline
from athletes a
left join schools_clubs sc on sc.id = a.current_school_club_id
join results r on r.athlete_id = a.id
join events e on e.id = r.event_id
join disciplines d on d.id = e.discipline_id
where d.category <> 'group'
group by a.id, a.handle, a.full_name, a.chinese_name, sc.slug, sc.name, sc.org_type;

create or replace view public.v_club_medal_tally
with (security_invoker = true) as
select
  sc.id as club_id,
  sc.slug,
  sc.name,
  sc.short_name,
  count(r.id)::int as result_count,
  count(*) filter (where r.medal = 'gold')::int as gold,
  count(*) filter (where r.medal = 'silver')::int as silver,
  count(*) filter (where r.medal = 'bronze')::int as bronze,
  count(*) filter (where r.medal in ('gold', 'silver', 'bronze'))::int as total_medals
from schools_clubs sc
join results r on r.school_club_id = sc.id
group by sc.id, sc.slug, sc.name, sc.short_name;

grant select on public.v_athlete_medal_stats to anon, authenticated;
grant select on public.v_club_medal_tally to anon, authenticated;

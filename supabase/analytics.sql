-- Privacy-friendly first-party page view analytics (no raw IP or PII stored).
-- visitor_hash is a daily salted SHA-256 of IP + User-Agent + YYYY-MM-DD.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  visitor_hash text not null,
  referrer_host text,
  device_type text not null default 'desktop', -- mobile | desktop
  created_at timestamptz default now() not null
);

create index if not exists page_views_created_idx on public.page_views (created_at desc);
create index if not exists page_views_path_created_idx on public.page_views (path, created_at desc);

alter table public.page_views enable row level security;

drop policy if exists "page_views admin read" on public.page_views;
create policy "page_views admin read" on public.page_views
  for select using (is_superadmin());

-- Aggregated traffic & visitor stats RPC for /admin?tab=stats
create or replace function public.get_admin_traffic_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today jsonb;
  v_7d jsonb;
  v_30d jsonb;
  v_all jsonb;
  v_daily jsonb;
  v_top_pages jsonb;
  v_top_referrers jsonb;
  v_devices jsonb;
begin
  select jsonb_build_object(
    'views', count(*)::int,
    'uniqueVisitors', count(distinct visitor_hash)::int
  ) into v_today
  from page_views
  where created_at >= date_trunc('day', now() at time zone 'Asia/Singapore') at time zone 'Asia/Singapore';

  select jsonb_build_object(
    'views', count(*)::int,
    'uniqueVisitors', count(distinct visitor_hash)::int
  ) into v_7d
  from page_views
  where created_at >= now() - interval '7 days';

  select jsonb_build_object(
    'views', count(*)::int,
    'uniqueVisitors', count(distinct visitor_hash)::int
  ) into v_30d
  from page_views
  where created_at >= now() - interval '30 days';

  select jsonb_build_object(
    'views', count(*)::int,
    'uniqueVisitors', count(distinct visitor_hash)::int
  ) into v_all
  from page_views;

  -- Daily series for last 14 days (Singapore time)
  select coalesce(jsonb_agg(row_to_json(t) order by t.day asc), '[]'::jsonb)
    into v_daily
    from (
      select
        to_char(d.day, 'YYYY-MM-DD') as day,
        coalesce(p.views, 0)::int as views,
        coalesce(p.uniques, 0)::int as "uniqueVisitors"
      from generate_series(
        (now() at time zone 'Asia/Singapore')::date - interval '13 days',
        (now() at time zone 'Asia/Singapore')::date,
        interval '1 day'
      ) as d(day)
      left join (
        select
          (created_at at time zone 'Asia/Singapore')::date as day,
          count(*)::int as views,
          count(distinct visitor_hash)::int as uniques
        from page_views
        where created_at >= now() - interval '15 days'
        group by 1
      ) p on p.day = d.day::date
    ) t;

  -- Top 20 visited pages in last 30 days
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_top_pages
    from (
      select
        path,
        count(*)::int as views,
        count(distinct visitor_hash)::int as "uniqueVisitors"
      from page_views
      where created_at >= now() - interval '30 days'
      group by path
      order by count(*) desc
      limit 20
    ) t;

  -- Top 10 referrers in last 30 days
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_top_referrers
    from (
      select
        coalesce(nullif(referrer_host, ''), 'Direct / Share link') as host,
        count(*)::int as views
      from page_views
      where created_at >= now() - interval '30 days'
      group by 1
      order by count(*) desc
      limit 10
    ) t;

  -- Device split in last 30 days
  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_devices
    from (
      select
        device_type as device,
        count(*)::int as views
      from page_views
      where created_at >= now() - interval '30 days'
      group by device_type
      order by count(*) desc
    ) t;

  return jsonb_build_object(
    'today', v_today,
    'last7d', v_7d,
    'last30d', v_30d,
    'allTime', v_all,
    'daily', v_daily,
    'topPages', v_top_pages,
    'topReferrers', v_top_referrers,
    'devices', v_devices
  );
end;
$$;

revoke all on function public.get_admin_traffic_stats() from public;
revoke all on function public.get_admin_traffic_stats() from anon;
revoke all on function public.get_admin_traffic_stats() from authenticated;
grant execute on function public.get_admin_traffic_stats() to service_role;

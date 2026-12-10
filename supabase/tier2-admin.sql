-- Tier 2 Admin Operations:
-- 1) Public-to-Admin Correction / Removal Requests Inbox table + RLS
-- 2) Atomic merge_clubs(p_source_id, p_target_id) RPC

create table if not exists public.correction_requests (
  id uuid default gen_random_uuid() primary key,
  category text not null default 'score_or_name', -- score_or_name | duplicate_merge | school_transfer | removal | other
  target_url text,
  requester_name text,
  requester_email text,
  details text not null,
  status text not null default 'open', -- open | resolved | dismissed
  admin_note text,
  reviewed_by_user_id uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz default now() not null
);

alter table public.correction_requests enable row level security;

drop policy if exists "corrections insert" on public.correction_requests;
create policy "corrections insert" on public.correction_requests
  for insert with check (status = 'open');

drop policy if exists "corrections admin read" on public.correction_requests;
create policy "corrections admin read" on public.correction_requests
  for select using (is_superadmin());

drop policy if exists "corrections admin update" on public.correction_requests;
create policy "corrections admin update" on public.correction_requests
  for update using (is_superadmin());

drop policy if exists "corrections admin delete" on public.correction_requests;
create policy "corrections admin delete" on public.correction_requests
  for delete using (is_superadmin());

-- Atomic duplicate-club merge function for superadmin
create or replace function public.merge_clubs(
  p_source_id uuid,
  p_target_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source record;
  v_target record;
  v_athletes_moved int := 0;
  v_results_moved int := 0;
  v_coaches_moved int := 0;
begin
  if p_source_id = p_target_id then
    raise exception 'Source and target club must be different.'
      using errcode = '22023';
  end if;

  if p_source_id < p_target_id then
    select * into v_source from schools_clubs where id = p_source_id for update;
    select * into v_target from schools_clubs where id = p_target_id for update;
  else
    select * into v_target from schools_clubs where id = p_target_id for update;
    select * into v_source from schools_clubs where id = p_source_id for update;
  end if;

  if v_source.id is null then
    raise exception 'Source school/club not found' using errcode = 'P0002';
  end if;
  if v_target.id is null then
    raise exception 'Target school/club not found' using errcode = 'P0002';
  end if;

  update schools_clubs
     set short_name = coalesce(v_target.short_name, v_source.short_name),
         chinese_name = coalesce(v_target.chinese_name, v_source.chinese_name),
         region = coalesce(v_target.region, v_source.region),
         website_url = coalesce(v_target.website_url, v_source.website_url)
   where id = p_target_id;

  update athletes
     set current_school_club_id = p_target_id,
         updated_at = now()
   where current_school_club_id = p_source_id;
  get diagnostics v_athletes_moved = row_count;

  update results
     set school_club_id = p_target_id
   where school_club_id = p_source_id;
  get diagnostics v_results_moved = row_count;

  update coach_squad_members
     set school_club_id = p_target_id
   where school_club_id = p_source_id;
  get diagnostics v_coaches_moved = row_count;

  delete from schools_clubs where id = p_source_id;

  return jsonb_build_object(
    'sourceId', p_source_id,
    'targetId', p_target_id,
    'targetSlug', v_target.slug,
    'athletesMoved', v_athletes_moved,
    'resultsMoved', v_results_moved,
    'coachesMoved', v_coaches_moved
  );
end;
$$;

revoke all on function public.merge_clubs(uuid, uuid) from public;
revoke all on function public.merge_clubs(uuid, uuid) from anon;
revoke all on function public.merge_clubs(uuid, uuid) from authenticated;
grant execute on function public.merge_clubs(uuid, uuid) to service_role;

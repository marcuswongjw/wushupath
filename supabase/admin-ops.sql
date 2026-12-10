-- Atomic duplicate-athlete merge function for superadmin data hygiene.
-- Moves all results, claims, family connections, coach squad memberships, and
-- logbook entries from p_source_id -> p_target_id, preserves non-null metadata
-- on p_target_id (falling back to p_source_id), and deletes p_source_id.

create or replace function public.merge_athletes(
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
  v_results_moved int := 0;
  v_claims_moved int := 0;
  v_family_moved int := 0;
  v_coach_moved int := 0;
  v_logbook_moved int := 0;
begin
  if p_source_id = p_target_id then
    raise exception 'Source and target athlete must be different.'
      using errcode = '22023';
  end if;

  -- Lock in deterministic UUID order to prevent deadlocks
  if p_source_id < p_target_id then
    select * into v_source from athletes where id = p_source_id for update;
    select * into v_target from athletes where id = p_target_id for update;
  else
    select * into v_target from athletes where id = p_target_id for update;
    select * into v_source from athletes where id = p_source_id for update;
  end if;

  if v_source.id is null then
    raise exception 'Source athlete not found' using errcode = 'P0002';
  end if;
  if v_target.id is null then
    raise exception 'Target athlete not found' using errcode = 'P0002';
  end if;

  -- Preserve metadata on target where target is blank
  update athletes
     set chinese_name = coalesce(v_target.chinese_name, v_source.chinese_name),
         cohort_year = coalesce(v_target.cohort_year, v_source.cohort_year),
         bio = coalesce(v_target.bio, v_source.bio),
         current_school_club_id = coalesce(v_target.current_school_club_id, v_source.current_school_club_id),
         claimed_by_user_id = coalesce(v_target.claimed_by_user_id, v_source.claimed_by_user_id),
         is_national_squad = (v_target.is_national_squad or v_source.is_national_squad),
         updated_at = now()
   where id = p_target_id;

  -- Move results
  update results
     set athlete_id = p_target_id
   where athlete_id = p_source_id;
  get diagnostics v_results_moved = row_count;

  -- Move profile claims
  update profile_claims
     set athlete_id = p_target_id
   where athlete_id = p_source_id;
  get diagnostics v_claims_moved = row_count;

  -- Merge family_connections without violating unique (parent_user_id, athlete_id)
  insert into family_connections (parent_user_id, athlete_id, status, created_at)
  select parent_user_id, p_target_id, status, created_at
    from family_connections
   where athlete_id = p_source_id
  on conflict (parent_user_id, athlete_id) do nothing;
  get diagnostics v_family_moved = row_count;
  delete from family_connections where athlete_id = p_source_id;

  -- Merge coach_squad_members without violating unique (coach_user_id, athlete_id)
  insert into coach_squad_members (coach_user_id, athlete_id, school_club_id, created_at)
  select coach_user_id, p_target_id, school_club_id, created_at
    from coach_squad_members
   where athlete_id = p_source_id
  on conflict (coach_user_id, athlete_id) do nothing;
  get diagnostics v_coach_moved = row_count;
  delete from coach_squad_members where athlete_id = p_source_id;

  -- Move logbook entries
  update logbook_entries
     set athlete_id = p_target_id
   where athlete_id = p_source_id;
  get diagnostics v_logbook_moved = row_count;

  -- Delete the duplicate source athlete
  delete from athletes where id = p_source_id;

  return jsonb_build_object(
    'sourceId', p_source_id,
    'targetId', p_target_id,
    'targetHandle', v_target.handle,
    'resultsMoved', v_results_moved,
    'claimsMoved', v_claims_moved,
    'familyMoved', v_family_moved,
    'coachMoved', v_coach_moved,
    'logbookMoved', v_logbook_moved
  );
end;
$$;

revoke all on function public.merge_athletes(uuid, uuid) from public;
revoke all on function public.merge_athletes(uuid, uuid) from anon;
revoke all on function public.merge_athletes(uuid, uuid) from authenticated;
grant execute on function public.merge_athletes(uuid, uuid) to service_role;

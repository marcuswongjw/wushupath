-- Atomic state-transition function for reviewing athlete profile claims.
-- Ensures claim status updates and relationship/ownership changes succeed or fail together,
-- prevents conflicting self-claims from silently overwriting an existing owner,
-- keeps parent connections separate from athlete self-ownership,
-- and revokes previously granted relationships when an approved claim is rejected.

create or replace function public.process_profile_claim(
  p_claim_id uuid,
  p_action text,
  p_reviewer_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claim record;
  v_athlete record;
  v_new_status claim_status;
  v_now timestamptz := now();
begin
  if p_action not in ('approve', 'reject') then
    raise exception 'Invalid action: %. Must be approve or reject.', p_action
      using errcode = '22023';
  end if;

  select id, athlete_id, requester_user_id, relationship, status
    into v_claim
    from profile_claims
   where id = p_claim_id
     for update;

  if not found then
    raise exception 'Claim not found'
      using errcode = 'P0002';
  end if;

  select id, claimed_by_user_id, current_school_club_id
    into v_athlete
    from athletes
   where id = v_claim.athlete_id
     for update;

  if not found then
    raise exception 'Athlete not found'
      using errcode = 'P0002';
  end if;

  v_new_status := case when p_action = 'approve' then 'approved'::claim_status else 'rejected'::claim_status end;

  if p_action = 'approve' then
    if v_claim.relationship = 'self' then
      if v_athlete.claimed_by_user_id is not null and v_athlete.claimed_by_user_id <> v_claim.requester_user_id then
        raise exception 'This athlete profile is already claimed by another user. Revoke the existing self-claim first.'
          using errcode = '23505';
      end if;

      update athletes
         set claimed_by_user_id = v_claim.requester_user_id,
             updated_at = v_now
       where id = v_athlete.id;

    elsif v_claim.relationship = 'parent' then
      -- Parent links live exclusively in family_connections; do not overwrite athlete self-ownership.
      insert into family_connections (parent_user_id, athlete_id, status)
      values (v_claim.requester_user_id, v_athlete.id, 'approved')
      on conflict (parent_user_id, athlete_id)
      do update set status = 'approved';

    elsif v_claim.relationship = 'coach' then
      insert into coach_squad_members (coach_user_id, athlete_id, school_club_id)
      values (v_claim.requester_user_id, v_athlete.id, v_athlete.current_school_club_id)
      on conflict (coach_user_id, athlete_id)
      do update set school_club_id = coalesce(excluded.school_club_id, coach_squad_members.school_club_id);
    end if;

  elsif p_action = 'reject' then
    -- If rejecting a previously approved claim, revoke the link it created.
    if v_claim.status = 'approved' then
      if v_claim.relationship = 'self' then
        update athletes
           set claimed_by_user_id = null,
               updated_at = v_now
         where id = v_athlete.id
           and claimed_by_user_id = v_claim.requester_user_id;

      elsif v_claim.relationship = 'parent' then
        delete from family_connections
         where parent_user_id = v_claim.requester_user_id
           and athlete_id = v_athlete.id;

      elsif v_claim.relationship = 'coach' then
        delete from coach_squad_members
         where coach_user_id = v_claim.requester_user_id
           and athlete_id = v_athlete.id;
      end if;
    end if;
  end if;

  update profile_claims
     set status = v_new_status,
         reviewed_by_user_id = p_reviewer_id,
         reviewed_at = v_now
   where id = v_claim.id;

  return jsonb_build_object(
    'id', v_claim.id,
    'status', v_new_status,
    'previous_status', v_claim.status
  );
end;
$$;

-- Restrict direct execution to service_role only (called from verified superadmin API route)
revoke all on function public.process_profile_claim(uuid, text, uuid) from public;
revoke all on function public.process_profile_claim(uuid, text, uuid) from anon;
revoke all on function public.process_profile_claim(uuid, text, uuid) from authenticated;
grant execute on function public.process_profile_claim(uuid, text, uuid) to service_role;

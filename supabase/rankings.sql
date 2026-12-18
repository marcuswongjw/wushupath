-- ============================================================================
-- WushuPath: Season Leaders & Rising Stars RPCs (Public Read-Only)
-- Run via Supabase SQL Editor or Management API.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_season_leaders(
  p_year integer DEFAULT NULL,
  p_track text DEFAULT 'all',
  p_gender text DEFAULT 'all',
  p_limit integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_years integer[];
  v_year integer;
  v_limit integer := GREATEST(1, LEAST(COALESCE(p_limit, 30), 100));
  v_medal_leaders jsonb;
  v_all_around jsonb;
  v_routine_highs jsonb;
BEGIN
  SELECT ARRAY_AGG(DISTINCT year ORDER BY year DESC)
    INTO v_years
    FROM public.competitions;

  v_year := COALESCE(p_year, v_years[1], EXTRACT(YEAR FROM NOW())::integer);

  -- 1. Season Medal Leaders (individual events only)
  WITH base AS (
    SELECT
      a.id AS athlete_id,
      a.handle,
      a.full_name,
      sc.name AS school_name,
      sc.slug AS school_slug,
      r.rank,
      r.medal,
      r.final_score,
      d.name AS discipline_name,
      d.category AS discipline_category,
      d.family AS discipline_family,
      e.gender AS event_gender
    FROM public.results r
    JOIN public.athletes a ON a.id = r.athlete_id
    JOIN public.events e ON e.id = r.event_id
    JOIN public.competitions c ON c.id = e.competition_id
    LEFT JOIN public.disciplines d ON d.id = e.discipline_id
    LEFT JOIN public.schools_clubs sc ON sc.id = COALESCE(a.current_school_club_id, r.school_club_id)
    WHERE c.year = v_year
      AND r.status = 'scored'
      AND r.final_score IS NOT NULL
      AND COALESCE(d.category, '') <> 'group'
      AND e.name NOT ILIKE '%group%'
      AND (
        p_gender = 'all'
        OR (p_gender = 'boys' AND LOWER(COALESCE(e.gender, '')) IN ('boys', 'male', 'men'))
        OR (p_gender = 'girls' AND LOWER(COALESCE(e.gender, '')) IN ('girls', 'female', 'women'))
      )
      AND (
        p_track = 'all'
        OR (p_track = 'international' AND (
          LOWER(COALESCE(d.name, '')) LIKE '%int.%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%optional%'
        ))
        OR (p_track = 'duan' AND (
          LOWER(COALESCE(d.name, '')) LIKE '%duan%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%elementary%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%wubuquan%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%traditional%'
        ))
        OR (p_track = 'taiji' AND LOWER(COALESCE(d.category, '')) = 'taiji')
      )
  ),
  agg AS (
    SELECT
      athlete_id,
      handle,
      full_name,
      MAX(school_name) AS school_name,
      MAX(school_slug) AS school_slug,
      COUNT(*) FILTER (WHERE medal = 'gold')::integer AS gold,
      COUNT(*) FILTER (WHERE medal = 'silver')::integer AS silver,
      COUNT(*) FILTER (WHERE medal = 'bronze')::integer AS bronze,
      COUNT(*) FILTER (WHERE rank IS NOT NULL AND rank <= 8)::integer AS top8,
      COUNT(*)::integer AS events_count,
      ROUND(MAX(final_score)::numeric, 2) AS best_score,
      (ARRAY_AGG(DISTINCT discipline_name ORDER BY discipline_name))[1:3] AS routines
    FROM base
    GROUP BY athlete_id, handle, full_name
    HAVING COUNT(*) FILTER (WHERE medal IS NOT NULL) > 0
    ORDER BY gold DESC, silver DESC, bronze DESC, top8 DESC, best_score DESC
    LIMIT v_limit
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(agg)), '[]'::jsonb)
    INTO v_medal_leaders
    FROM agg;

  -- 2. All-Around Multi-Category Standouts (medaled in barehand + weapon in same year)
  WITH base AS (
    SELECT
      a.id AS athlete_id,
      a.handle,
      a.full_name,
      sc.name AS school_name,
      sc.slug AS school_slug,
      r.medal,
      r.final_score,
      d.name AS discipline_name,
      CASE
        WHEN LOWER(COALESCE(d.name, '')) ~ '(daoshu|jianshu|nandao|short weapon|double weapon|taijijian|taijishan)' THEN 'short_weapon'
        WHEN LOWER(COALESCE(d.name, '')) ~ '(qiangshu|gunshu|nangun|long weapon|soft weapon)' THEN 'long_weapon'
        ELSE 'barehand'
      END AS weapon_bucket
    FROM public.results r
    JOIN public.athletes a ON a.id = r.athlete_id
    JOIN public.events e ON e.id = r.event_id
    JOIN public.competitions c ON c.id = e.competition_id
    LEFT JOIN public.disciplines d ON d.id = e.discipline_id
    LEFT JOIN public.schools_clubs sc ON sc.id = COALESCE(a.current_school_club_id, r.school_club_id)
    WHERE c.year = v_year
      AND r.status = 'scored'
      AND r.medal IS NOT NULL
      AND r.final_score IS NOT NULL
      AND COALESCE(d.category, '') <> 'group'
      AND e.name NOT ILIKE '%group%'
      AND (
        p_gender = 'all'
        OR (p_gender = 'boys' AND LOWER(COALESCE(e.gender, '')) IN ('boys', 'male', 'men'))
        OR (p_gender = 'girls' AND LOWER(COALESCE(e.gender, '')) IN ('girls', 'female', 'women'))
      )
  ),
  aa AS (
    SELECT
      athlete_id,
      handle,
      full_name,
      MAX(school_name) AS school_name,
      MAX(school_slug) AS school_slug,
      COUNT(DISTINCT weapon_bucket)::integer AS categories_count,
      ARRAY_AGG(DISTINCT weapon_bucket ORDER BY weapon_bucket) AS buckets,
      COUNT(*) FILTER (WHERE medal = 'gold')::integer AS gold,
      COUNT(*)::integer AS podiums,
      ROUND(AVG(final_score)::numeric, 2) AS avg_score,
      ROUND(MAX(final_score)::numeric, 2) AS best_score
    FROM base
    GROUP BY athlete_id, handle, full_name
    HAVING COUNT(DISTINCT weapon_bucket) >= 3
       OR (COUNT(DISTINCT weapon_bucket) = 2 AND COUNT(*) FILTER (WHERE medal = 'gold') >= 2)
    ORDER BY categories_count DESC, gold DESC, podiums DESC, avg_score DESC
    LIMIT 12
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(aa)), '[]'::jsonb)
    INTO v_all_around
    FROM aa;

  -- 3. Top Verified Scores by Major Routine (routines with >= 10 entries in selected year)
  WITH routine_counts AS (
    SELECT d.id AS discipline_id, d.name AS discipline_name, d.family, COUNT(*) AS cnt
    FROM public.results r
    JOIN public.events e ON e.id = r.event_id
    JOIN public.competitions c ON c.id = e.competition_id
    JOIN public.disciplines d ON d.id = e.discipline_id
    WHERE c.year = v_year
      AND r.status = 'scored'
      AND r.final_score IS NOT NULL
      AND COALESCE(d.category, '') <> 'group'
      AND (
        p_gender = 'all'
        OR (p_gender = 'boys' AND LOWER(COALESCE(e.gender, '')) IN ('boys', 'male', 'men'))
        OR (p_gender = 'girls' AND LOWER(COALESCE(e.gender, '')) IN ('girls', 'female', 'women'))
      )
      AND (
        p_track = 'all'
        OR (p_track = 'international' AND (
          LOWER(COALESCE(d.name, '')) LIKE '%int.%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%optional%'
        ))
        OR (p_track = 'duan' AND (
          LOWER(COALESCE(d.name, '')) LIKE '%duan%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%elementary%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%wubuquan%'
          OR LOWER(COALESCE(d.name, '')) LIKE '%traditional%'
        ))
        OR (p_track = 'taiji' AND LOWER(COALESCE(d.category, '')) = 'taiji')
      )
    GROUP BY d.id, d.name, d.family
    HAVING COUNT(*) >= 10
  ),
  ranked AS (
    SELECT
      rc.discipline_name,
      rc.family,
      rc.cnt::integer AS field_entries,
      a.handle,
      a.full_name,
      sc.name AS school_name,
      sc.slug AS school_slug,
      ROUND(r.final_score::numeric, 2) AS best_score,
      c.name AS competition_name,
      c.slug AS competition_slug,
      e.slug AS event_slug,
      e.division,
      ROW_NUMBER() OVER (PARTITION BY rc.discipline_id ORDER BY r.final_score DESC, r.rank ASC NULLS LAST) AS rn
    FROM routine_counts rc
    JOIN public.events e ON e.discipline_id = rc.discipline_id
    JOIN public.competitions c ON c.id = e.competition_id AND c.year = v_year
    JOIN public.results r ON r.event_id = e.id AND r.status = 'scored' AND r.final_score IS NOT NULL
    JOIN public.athletes a ON a.id = r.athlete_id
    LEFT JOIN public.schools_clubs sc ON sc.id = COALESCE(a.current_school_club_id, r.school_club_id)
    WHERE (
      p_gender = 'all'
      OR (p_gender = 'boys' AND LOWER(COALESCE(e.gender, '')) IN ('boys', 'male', 'men'))
      OR (p_gender = 'girls' AND LOWER(COALESCE(e.gender, '')) IN ('girls', 'female', 'women'))
    )
  ),
  top_r AS (
    SELECT
      discipline_name, family, field_entries, handle, full_name,
      school_name, school_slug, best_score, competition_name, competition_slug, event_slug, division
    FROM ranked
    WHERE rn = 1
    ORDER BY best_score DESC
    LIMIT 12
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(top_r)), '[]'::jsonb)
    INTO v_routine_highs
    FROM top_r;

  RETURN jsonb_build_object(
    'available_years', COALESCE(to_jsonb(v_years), '[]'::jsonb),
    'selected_year', v_year,
    'medal_leaders', v_medal_leaders,
    'all_around', v_all_around,
    'routine_highs', v_routine_highs
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_rising_stars(
  p_limit integer DEFAULT 16
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit integer := GREATEST(1, LEAST(COALESCE(p_limit, 16), 50));
  v_climbers jsonb;
  v_step_ups jsonb;
BEGIN
  -- 1. Fastest Score Climbers (same canonical discipline across >= 2 years, latest >= 2025)
  WITH per_year AS (
    SELECT
      a.id AS athlete_id,
      a.handle,
      a.full_name,
      sc.name AS school_name,
      sc.slug AS school_slug,
      d.id AS discipline_id,
      d.name AS discipline_name,
      c.year,
      MAX(r.final_score) AS best_score,
      MIN(r.rank) AS best_rank,
      (ARRAY_AGG(r.medal ORDER BY r.final_score DESC))[1] AS best_medal
    FROM public.results r
    JOIN public.athletes a ON a.id = r.athlete_id
    JOIN public.events e ON e.id = r.event_id
    JOIN public.competitions c ON c.id = e.competition_id
    JOIN public.disciplines d ON d.id = e.discipline_id
    LEFT JOIN public.schools_clubs sc ON sc.id = COALESCE(a.current_school_club_id, r.school_club_id)
    WHERE r.status = 'scored'
      AND r.final_score IS NOT NULL
      AND r.final_score >= 5.5
      AND COALESCE(d.category, '') <> 'group'
    GROUP BY a.id, a.handle, a.full_name, sc.name, sc.slug, d.id, d.name, c.year
  ),
  bounds AS (
    SELECT
      athlete_id,
      handle,
      full_name,
      MAX(school_name) AS school_name,
      MAX(school_slug) AS school_slug,
      discipline_name,
      MIN(year)::integer AS from_year,
      MAX(year)::integer AS to_year,
      (ARRAY_AGG(best_score ORDER BY year ASC))[1] AS from_score,
      (ARRAY_AGG(best_score ORDER BY year DESC))[1] AS to_score,
      (ARRAY_AGG(best_rank ORDER BY year DESC))[1]::integer AS latest_rank,
      (ARRAY_AGG(best_medal ORDER BY year DESC))[1] AS latest_medal
    FROM per_year
    GROUP BY athlete_id, handle, full_name, discipline_id, discipline_name
    HAVING COUNT(DISTINCT year) >= 2 AND MAX(year) >= 2025
  ),
  best_per_athlete AS (
    SELECT
      handle,
      full_name,
      school_name,
      school_slug,
      discipline_name,
      from_year,
      to_year,
      ROUND(from_score::numeric, 2) AS from_score,
      ROUND(to_score::numeric, 2) AS to_score,
      ROUND((to_score - from_score)::numeric, 2) AS gain,
      latest_rank,
      latest_medal,
      ROW_NUMBER() OVER (PARTITION BY athlete_id ORDER BY (to_score - from_score) DESC, to_score DESC) AS rn
    FROM bounds
    WHERE (to_score - from_score) >= 0.25
      AND to_score >= 8.20
  ),
  top_climbers AS (
    SELECT
      handle, full_name, school_name, school_slug, discipline_name,
      from_year, to_year, from_score, to_score, gain, latest_rank, latest_medal
    FROM best_per_athlete
    WHERE rn = 1
    ORDER BY gain DESC, to_score DESC
    LIMIT v_limit
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(top_climbers)), '[]'::jsonb)
    INTO v_climbers
    FROM top_climbers;

  -- 2. Step-Up Performers (moved up a difficulty tier across years and still medaled Top 3 in 2025/2026)
  WITH tiered AS (
    SELECT
      a.id AS athlete_id,
      a.handle,
      a.full_name,
      sc.name AS school_name,
      sc.slug AS school_slug,
      c.year,
      d.name AS discipline_name,
      r.rank,
      r.medal,
      r.final_score,
      CASE
        WHEN LOWER(d.name) ~ '(optional|3rd int)' THEN 4
        WHEN LOWER(d.name) ~ '(2nd int)' THEN 3
        WHEN LOWER(d.name) ~ '(1st int|42-form|42 style)' THEN 2
        WHEN LOWER(d.name) ~ '(duan|elementary|wubuquan|24-form|32-form)' THEN 1
        ELSE 0
      END AS tier_num,
      CASE
        WHEN LOWER(d.name) ~ '(optional|3rd int)' THEN '3rd Int. / Optional'
        WHEN LOWER(d.name) ~ '(2nd int)' THEN '2nd International'
        WHEN LOWER(d.name) ~ '(1st int|42-form|42 style)' THEN '1st Int. / 42-Form'
        WHEN LOWER(d.name) ~ '(duan|elementary|wubuquan|24-form|32-form)' THEN 'Duan / Formulated'
        ELSE 'Other'
      END AS tier_label
    FROM public.results r
    JOIN public.athletes a ON a.id = r.athlete_id
    JOIN public.events e ON e.id = r.event_id
    JOIN public.competitions c ON c.id = e.competition_id
    JOIN public.disciplines d ON d.id = e.discipline_id
    LEFT JOIN public.schools_clubs sc ON sc.id = COALESCE(a.current_school_club_id, r.school_club_id)
    WHERE r.status = 'scored'
      AND r.final_score IS NOT NULL
      AND COALESCE(d.category, '') <> 'group'
  ),
  earliest_tier AS (
    SELECT
      athlete_id,
      MIN(tier_num) FILTER (WHERE tier_num > 0) AS min_tier,
      MIN(year) AS first_year
    FROM tiered
    WHERE tier_num > 0
    GROUP BY athlete_id
  ),
  step_candidates AS (
    SELECT
      t.athlete_id,
      t.handle,
      t.full_name,
      t.school_name,
      t.school_slug,
      et.first_year::integer AS from_year,
      t.year::integer AS to_year,
      CASE et.min_tier
        WHEN 1 THEN 'Duan / Formulated'
        WHEN 2 THEN '1st Int. / 42-Form'
        WHEN 3 THEN '2nd International'
        ELSE 'Foundation'
      END AS from_tier,
      t.tier_label AS to_tier,
      t.discipline_name,
      ROUND(t.final_score::numeric, 2) AS latest_score,
      t.rank::integer AS latest_rank,
      t.medal AS latest_medal,
      (t.tier_num - et.min_tier)::integer AS tier_jump,
      ROW_NUMBER() OVER (PARTITION BY t.athlete_id ORDER BY t.year DESC, t.tier_num DESC, t.rank ASC, t.final_score DESC) AS rn
    FROM tiered t
    JOIN earliest_tier et ON et.athlete_id = t.athlete_id
    WHERE t.year >= 2025
      AND t.year > et.first_year
      AND t.tier_num > et.min_tier
      AND t.medal IS NOT NULL
  ),
  top_step_ups AS (
    SELECT
      handle, full_name, school_name, school_slug,
      from_year, to_year, from_tier, to_tier, tier_jump,
      discipline_name, latest_score, latest_rank, latest_medal
    FROM step_candidates
    WHERE rn = 1
    ORDER BY to_year DESC, tier_jump DESC, latest_rank ASC, latest_score DESC
    LIMIT v_limit
  )
  SELECT COALESCE(jsonb_agg(to_jsonb(top_step_ups)), '[]'::jsonb)
    INTO v_step_ups
    FROM top_step_ups;

  RETURN jsonb_build_object(
    'fastest_climbers', v_climbers,
    'step_up_performers', v_step_ups
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_season_leaders(integer, text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_rising_stars(integer) TO anon, authenticated;

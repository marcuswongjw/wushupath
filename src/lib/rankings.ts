import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

export type RankingsTrack = "all" | "international" | "duan" | "taiji";
export type RankingsGender = "all" | "boys" | "girls";

export interface SeasonLeaderEntry {
  handle: string;
  fullName: string;
  schoolName: string;
  schoolSlug: string | null;
  gender: "boys" | "girls" | "unknown";
  track: Exclude<RankingsTrack, "all">;
  gold: number;
  silver: number;
  bronze: number;
  top8: number;
  eventsCount: number;
  bestScore: number;
  routines: string[];
}

export interface AllAroundEntry {
  handle: string;
  fullName: string;
  schoolName: string;
  schoolSlug: string | null;
  gender: "boys" | "girls" | "unknown";
  categoriesCount: number;
  buckets: string[];
  gold: number;
  podiums: number;
  avgScore: number;
  bestScore: number;
}

export interface RoutineHighEntry {
  disciplineName: string;
  family: string;
  track: Exclude<RankingsTrack, "all">;
  gender: "boys" | "girls" | "unknown";
  fieldEntries: number;
  handle: string;
  fullName: string;
  schoolName: string;
  schoolSlug: string | null;
  bestScore: number;
  competitionName: string;
  competitionSlug: string;
  eventSlug: string;
  division: string;
}

export interface FastestClimberEntry {
  handle: string;
  fullName: string;
  schoolName: string;
  schoolSlug: string | null;
  disciplineName: string;
  competitionSeries: string;
  fromYear: number;
  toYear: number;
  fromScore: number;
  toScore: number;
  gain: number;
  latestRank: number | null;
  latestMedal: string | null;
}

export interface StepUpPerformerEntry {
  handle: string;
  fullName: string;
  schoolName: string;
  schoolSlug: string | null;
  fromYear: number;
  toYear: number;
  fromTier: string;
  toTier: string;
  tierJump: number;
  disciplineName: string;
  latestScore: number;
  latestRank: number | null;
  latestMedal: string | null;
}

export interface YearRankingsBucket {
  year: number;
  /** Compact medalist records grouped by (athlete, track) for instant client filtering */
  leaders: SeasonLeaderEntry[];
  allAround: AllAroundEntry[];
  routineHighs: RoutineHighEntry[];
}

export interface RankingsDataset {
  availableYears: number[];
  byYear: Record<number, YearRankingsBucket>;
  fastestClimbers: FastestClimberEntry[];
  stepUpPerformers: StepUpPerformerEntry[];
  generatedAt: string;
}

function getSupabasePublic() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function classifyTrack(
  discName: string,
  discCategory: string
): Exclude<RankingsTrack, "all"> {
  const lower = discName.toLowerCase();
  const cat = discCategory.toLowerCase();
  if (cat === "taiji" || lower.includes("taiji")) return "taiji";
  if (lower.includes("int.") || lower.includes("optional")) return "international";
  return "duan";
}

function classifyGender(rawGender: string | null | undefined): "boys" | "girls" | "unknown" {
  const g = (rawGender ?? "").toLowerCase();
  if (g === "boys" || g === "male" || g === "men") return "boys";
  if (g === "girls" || g === "female" || g === "women") return "girls";
  return "unknown";
}

function classifyWeaponBucket(discName: string): "barehand" | "short_weapon" | "long_weapon" {
  const lower = discName.toLowerCase();
  if (
    /(daoshu|jianshu|nandao|short weapon|double weapon|taijijian|taijishan)/.test(lower)
  ) {
    return "short_weapon";
  }
  if (/(qiangshu|gunshu|nangun|long weapon|soft weapon)/.test(lower)) {
    return "long_weapon";
  }
  return "barehand";
}

function classifyTier(discName: string): { num: number; label: string } {
  const lower = discName.toLowerCase();
  if (/(optional|3rd int)/.test(lower)) return { num: 4, label: "3rd Int. / Optional" };
  if (/2nd int/.test(lower)) return { num: 3, label: "2nd International" };
  if (/(1st int|42-form|42 style)/.test(lower)) return { num: 2, label: "1st Int. / 42-Form" };
  if (/(duan|elementary|wubuquan|24-form|32-form)/.test(lower)) {
    return { num: 1, label: "Duan / Formulated" };
  }
  return { num: 0, label: "Other" };
}

async function computeRankingsDataset(): Promise<RankingsDataset> {
  const sb = getSupabasePublic();
  const empty: RankingsDataset = {
    availableYears: [],
    byYear: {},
    fastestClimbers: [],
    stepUpPerformers: [],
    generatedAt: new Date().toISOString(),
  };
  if (!sb) return empty;

  const [{ data: comps }, { data: discs }, { data: clubs }] = await Promise.all([
    sb.from("competitions").select("id, slug, name, year"),
    sb.from("disciplines").select("id, name, family, category"),
    sb.from("schools_clubs").select("id, slug, name"),
  ]);

  const compMap = new Map(
    (comps ?? []).map((c) => [c.id as string, c as { id: string; slug: string; name: string; year: number }])
  );
  const discMap = new Map(
    (discs ?? []).map((d) => [
      d.id as string,
      d as { id: string; name: string; family: string; category: string },
    ])
  );
  const clubMap = new Map(
    (clubs ?? []).map((c) => [c.id as string, c as { id: string; slug: string; name: string }])
  );

  // Fetch events & athletes in parallel paginated batches
  const [{ count: evCount }, { count: athCount }, { count: resCount }] = await Promise.all([
    sb.from("events").select("id", { count: "exact", head: true }),
    sb.from("athletes").select("id", { count: "exact", head: true }),
    sb
      .from("results")
      .select("id", { count: "exact", head: true })
      .eq("status", "scored")
      .not("final_score", "is", null),
  ]);

  const evPages = Math.max(1, Math.ceil((evCount ?? 0) / 1000));
  const athPages = Math.max(1, Math.ceil((athCount ?? 0) / 1000));
  const resPages = Math.max(1, Math.ceil((resCount ?? 0) / 1000));

  const [evBatches, athBatches, resBatches] = await Promise.all([
    Promise.all(
      Array.from({ length: evPages }, (_, i) =>
        sb
          .from("events")
          .select("id, competition_id, discipline_id, slug, division, gender, name")
          .range(i * 1000, (i + 1) * 1000 - 1)
      )
    ),
    Promise.all(
      Array.from({ length: athPages }, (_, i) =>
        sb
          .from("athletes")
          .select("id, handle, full_name, current_school_club_id")
          .range(i * 1000, (i + 1) * 1000 - 1)
      )
    ),
    Promise.all(
      Array.from({ length: resPages }, (_, i) =>
        sb
          .from("results")
          .select("athlete_id, event_id, school_club_id, rank, medal, final_score")
          .eq("status", "scored")
          .not("final_score", "is", null)
          .range(i * 1000, (i + 1) * 1000 - 1)
      )
    ),
  ]);

  const eventMap = new Map<
    string,
    {
      id: string;
      competition_id: string;
      discipline_id: string | null;
      slug: string;
      division: string;
      gender: string | null;
      name: string;
    }
  >();
  for (const b of evBatches) {
    for (const e of b.data ?? []) eventMap.set(e.id as string, e);
  }

  const athleteMap = new Map<
    string,
    { id: string; handle: string; full_name: string; current_school_club_id: string | null }
  >();
  for (const b of athBatches) {
    for (const a of b.data ?? []) athleteMap.set(a.id as string, a);
  }

  const availableYears = [
    ...new Set((comps ?? []).map((c) => Number(c.year)).filter((y) => !Number.isNaN(y))),
  ].sort((a, b) => b - a);

  // Accumulators
  // 1) Season leaders per (year, athleteId, track)
  const leaderAcc = new Map<
    string,
    {
      year: number;
      athleteId: string;
      handle: string;
      fullName: string;
      schoolName: string;
      schoolSlug: string | null;
      gender: "boys" | "girls" | "unknown";
      track: Exclude<RankingsTrack, "all">;
      gold: number;
      silver: number;
      bronze: number;
      top8: number;
      eventsCount: number;
      bestScore: number;
      routines: Set<string>;
    }
  >();

  // 2) All-around per (year, athleteId)
  const allAroundAcc = new Map<
    string,
    {
      year: number;
      handle: string;
      fullName: string;
      schoolName: string;
      schoolSlug: string | null;
      gender: "boys" | "girls" | "unknown";
      buckets: Set<string>;
      gold: number;
      podiums: number;
      scoreSum: number;
      bestScore: number;
    }
  >();

  // 3) Routine high scores per (year, disciplineId, gender)
  const routineAcc = new Map<
    string,
    {
      year: number;
      disciplineName: string;
      family: string;
      track: Exclude<RankingsTrack, "all">;
      gender: "boys" | "girls" | "unknown";
      count: number;
      best: {
        handle: string;
        fullName: string;
        schoolName: string;
        schoolSlug: string | null;
        score: number;
        rank: number;
        competitionName: string;
        competitionSlug: string;
        eventSlug: string;
        division: string;
      } | null;
    }
  >();

  // 4) Climbers per (athleteId, disciplineId, competitionSeriesKey, year)
  const climberYearAcc = new Map<
    string,
    {
      athleteId: string;
      handle: string;
      fullName: string;
      schoolName: string;
      schoolSlug: string | null;
      disciplineId: string;
      disciplineName: string;
      seriesKey: string;
      seriesLabel: string;
      year: number;
      bestScore: number;
      bestRank: number | null;
      bestMedal: string | null;
    }
  >();

  // 5) Step-up tiers per athleteId
  const athleteTiers = new Map<
    string,
    {
      handle: string;
      fullName: string;
      schoolName: string;
      schoolSlug: string | null;
      minTier: number;
      firstYear: number;
      podiumEntries: Array<{
        year: number;
        tierNum: number;
        tierLabel: string;
        disciplineName: string;
        score: number;
        rank: number | null;
        medal: string | null;
      }>;
    }
  >();

  for (const b of resBatches) {
    for (const r of b.data ?? []) {
      const ev = eventMap.get(r.event_id as string);
      if (!ev) continue;
      const comp = compMap.get(ev.competition_id);
      if (!comp) continue;
      const disc = ev.discipline_id ? discMap.get(ev.discipline_id) : undefined;
      if (disc?.category === "group" || ev.name.toLowerCase().includes("group")) continue;

      const ath = athleteMap.get(r.athlete_id as string);
      if (!ath) continue;
      const score = Number(r.final_score);
      if (Number.isNaN(score) || score <= 0) continue;

      const club =
        (ath.current_school_club_id ? clubMap.get(ath.current_school_club_id) : undefined) ??
        (r.school_club_id ? clubMap.get(r.school_club_id as string) : undefined);
      const schoolName = club?.name ?? "Independent";
      const schoolSlug = club?.slug ?? null;
      const discName = disc?.name ?? ev.name;
      const track = classifyTrack(discName, disc?.category ?? "");
      const gender = classifyGender(ev.gender);
      const year = comp.year;
      const rank = typeof r.rank === "number" ? r.rank : null;
      const medal = (r.medal as string | null) ?? null;

      // 1. Leader acc
      const lKey = `${year}:${ath.id}:${track}`;
      let la = leaderAcc.get(lKey);
      if (!la) {
        la = {
          year,
          athleteId: ath.id,
          handle: ath.handle,
          fullName: ath.full_name,
          schoolName,
          schoolSlug,
          gender,
          track,
          gold: 0,
          silver: 0,
          bronze: 0,
          top8: 0,
          eventsCount: 0,
          bestScore: 0,
          routines: new Set(),
        };
        leaderAcc.set(lKey, la);
      }
      if (la.gender === "unknown" && gender !== "unknown") la.gender = gender;
      if (medal === "gold") la.gold++;
      else if (medal === "silver") la.silver++;
      else if (medal === "bronze") la.bronze++;
      if (rank !== null && rank <= 8) la.top8++;
      la.eventsCount++;
      if (score > la.bestScore) la.bestScore = score;
      la.routines.add(discName);

      // 2. All-around acc (podiums only)
      if (medal) {
        const aaKey = `${year}:${ath.id}`;
        let aa = allAroundAcc.get(aaKey);
        if (!aa) {
          aa = {
            year,
            handle: ath.handle,
            fullName: ath.full_name,
            schoolName,
            schoolSlug,
            gender,
            buckets: new Set(),
            gold: 0,
            podiums: 0,
            scoreSum: 0,
            bestScore: 0,
          };
          allAroundAcc.set(aaKey, aa);
        }
        if (aa.gender === "unknown" && gender !== "unknown") aa.gender = gender;
        aa.buckets.add(classifyWeaponBucket(discName));
        if (medal === "gold") aa.gold++;
        aa.podiums++;
        aa.scoreSum += score;
        if (score > aa.bestScore) aa.bestScore = score;
      }

      // 3. Routine high scores
      if (disc) {
        const rKey = `${year}:${disc.id}:${gender}`;
        let ra = routineAcc.get(rKey);
        if (!ra) {
          ra = {
            year,
            disciplineName: disc.name,
            family: disc.family,
            track,
            gender,
            count: 0,
            best: null,
          };
          routineAcc.set(rKey, ra);
        }
        ra.count++;
        const rankSort = rank ?? 999;
        if (
          !ra.best ||
          score > ra.best.score ||
          (score === ra.best.score && rankSort < ra.best.rank)
        ) {
          ra.best = {
            handle: ath.handle,
            fullName: ath.full_name,
            schoolName,
            schoolSlug,
            score,
            rank: rankSort,
            competitionName: comp.name,
            competitionSlug: comp.slug,
            eventSlug: ev.slug,
            division: ev.division,
          };
        }

        // 4. Climbers acc: strictly same routine + same competition series across years (scores >= 5.5)
        if (score >= 5.5) {
          const seriesKey = comp.slug.replace(/^\d{4}-/, "");
          const seriesLabel = comp.name
            .replace(/^\d{4}\s+/, "")
            .replace(/National School Games/i, "NSG")
            .replace(/Singapore National Wushu Championships/i, "National Championships")
            .replace(/Pesta Sukan Wushu Championships/i, "Pesta Sukan");
          const cKey = `${ath.id}:${disc.id}:${seriesKey}:${year}`;
          const prev = climberYearAcc.get(cKey);
          if (!prev || score > prev.bestScore) {
            climberYearAcc.set(cKey, {
              athleteId: ath.id,
              handle: ath.handle,
              fullName: ath.full_name,
              schoolName,
              schoolSlug,
              disciplineId: disc.id,
              disciplineName: disc.name,
              seriesKey,
              seriesLabel,
              year,
              bestScore: score,
              bestRank: rank,
              bestMedal: medal,
            });
          }
        }

        // 5. Step-up tiers
        const tier = classifyTier(disc.name);
        if (tier.num > 0) {
          let at = athleteTiers.get(ath.id);
          if (!at) {
            at = {
              handle: ath.handle,
              fullName: ath.full_name,
              schoolName,
              schoolSlug,
              minTier: tier.num,
              firstYear: year,
              podiumEntries: [],
            };
            athleteTiers.set(ath.id, at);
          }
          if (tier.num < at.minTier) at.minTier = tier.num;
          if (year < at.firstYear) at.firstYear = year;
          if (medal) {
            at.podiumEntries.push({
              year,
              tierNum: tier.num,
              tierLabel: tier.label,
              disciplineName: disc.name,
              score,
              rank,
              medal,
            });
          }
        }
      }
    }
  }

  // Finalize per-year buckets
  const byYear: Record<number, YearRankingsBucket> = {};
  for (const yr of availableYears) {
    const leaders: SeasonLeaderEntry[] = [];
    for (const la of leaderAcc.values()) {
      if (la.year !== yr) continue;
      if (la.gold + la.silver + la.bronze === 0) continue;
      leaders.push({
        handle: la.handle,
        fullName: la.fullName,
        schoolName: la.schoolName,
        schoolSlug: la.schoolSlug,
        gender: la.gender,
        track: la.track,
        gold: la.gold,
        silver: la.silver,
        bronze: la.bronze,
        top8: la.top8,
        eventsCount: la.eventsCount,
        bestScore: Number(la.bestScore.toFixed(2)),
        routines: [...la.routines].slice(0, 3),
      });
    }
    leaders.sort(
      (a, b) =>
        b.gold - a.gold ||
        b.silver - a.silver ||
        b.bronze - a.bronze ||
        b.top8 - a.top8 ||
        b.bestScore - a.bestScore
    );

    const allAround: AllAroundEntry[] = [];
    for (const aa of allAroundAcc.values()) {
      if (aa.year !== yr) continue;
      if (aa.buckets.size < 3 && !(aa.buckets.size === 2 && aa.gold >= 2)) continue;
      allAround.push({
        handle: aa.handle,
        fullName: aa.fullName,
        schoolName: aa.schoolName,
        schoolSlug: aa.schoolSlug,
        gender: aa.gender,
        categoriesCount: aa.buckets.size,
        buckets: [...aa.buckets].sort(),
        gold: aa.gold,
        podiums: aa.podiums,
        avgScore: Number((aa.scoreSum / aa.podiums).toFixed(2)),
        bestScore: Number(aa.bestScore.toFixed(2)),
      });
    }
    allAround.sort(
      (a, b) =>
        b.categoriesCount - a.categoriesCount ||
        b.gold - a.gold ||
        b.podiums - a.podiums ||
        b.avgScore - a.avgScore
    );

    const routineHighs: RoutineHighEntry[] = [];
    for (const ra of routineAcc.values()) {
      if (ra.year !== yr || ra.count < 8 || !ra.best) continue;
      routineHighs.push({
        disciplineName: ra.disciplineName,
        family: ra.family,
        track: ra.track,
        gender: ra.gender,
        fieldEntries: ra.count,
        handle: ra.best.handle,
        fullName: ra.best.fullName,
        schoolName: ra.best.schoolName,
        schoolSlug: ra.best.schoolSlug,
        bestScore: Number(ra.best.score.toFixed(2)),
        competitionName: ra.best.competitionName,
        competitionSlug: ra.best.competitionSlug,
        eventSlug: ra.best.eventSlug,
        division: ra.best.division,
      });
    }
    routineHighs.sort((a, b) => b.bestScore - a.bestScore || b.fieldEntries - a.fieldEntries);

    byYear[yr] = {
      year: yr,
      leaders: leaders.slice(0, 250),
      allAround: allAround.slice(0, 30),
      routineHighs: routineHighs.slice(0, 40),
    };
  }

  // Finalize Fastest Climbers (strictly same routine in same competition series)
  const byAthDiscSeries = new Map<
    string,
    Array<typeof climberYearAcc extends Map<string, infer V> ? V : never>
  >();
  for (const row of climberYearAcc.values()) {
    const k = `${row.athleteId}:${row.disciplineId}:${row.seriesKey}`;
    const arr = byAthDiscSeries.get(k) ?? [];
    arr.push(row);
    byAthDiscSeries.set(k, arr);
  }
  const bestClimberByAth = new Map<string, FastestClimberEntry>();
  for (const arr of byAthDiscSeries.values()) {
    if (arr.length < 2) continue;
    arr.sort((a, b) => a.year - b.year);
    const first = arr[0];
    const last = arr[arr.length - 1];
    if (last.year < 2025) continue;
    const gain = Number((last.bestScore - first.bestScore).toFixed(2));
    if (gain < 0.25 || last.bestScore < 8.2) continue;
    const cand: FastestClimberEntry = {
      handle: last.handle,
      fullName: last.fullName,
      schoolName: last.schoolName,
      schoolSlug: last.schoolSlug,
      disciplineName: last.disciplineName,
      competitionSeries: last.seriesLabel,
      fromYear: first.year,
      toYear: last.year,
      fromScore: Number(first.bestScore.toFixed(2)),
      toScore: Number(last.bestScore.toFixed(2)),
      gain,
      latestRank: last.bestRank,
      latestMedal: last.bestMedal,
    };
    const prev = bestClimberByAth.get(last.athleteId);
    if (!prev || cand.gain > prev.gain || (cand.gain === prev.gain && cand.toScore > prev.toScore)) {
      bestClimberByAth.set(last.athleteId, cand);
    }
  }
  const fastestClimbers = [...bestClimberByAth.values()]
    .sort((a, b) => b.gain - a.gain || b.toScore - a.toScore)
    .slice(0, 24);

  // Finalize Step-Up Performers
  const tierLabels: Record<number, string> = {
    1: "Duan / Formulated",
    2: "1st Int. / 42-Form",
    3: "2nd International",
    4: "3rd Int. / Optional",
  };
  const stepUpPerformers: StepUpPerformerEntry[] = [];
  for (const at of athleteTiers.values()) {
    const qualifying = at.podiumEntries.filter(
      (p) => p.year >= 2025 && p.year > at.firstYear && p.tierNum > at.minTier
    );
    if (qualifying.length === 0) continue;
    qualifying.sort(
      (a, b) =>
        b.year - a.year ||
        b.tierNum - a.tierNum ||
        (a.rank ?? 99) - (b.rank ?? 99) ||
        b.score - a.score
    );
    const best = qualifying[0];
    stepUpPerformers.push({
      handle: at.handle,
      fullName: at.fullName,
      schoolName: at.schoolName,
      schoolSlug: at.schoolSlug,
      fromYear: at.firstYear,
      toYear: best.year,
      fromTier: tierLabels[at.minTier] ?? "Foundation",
      toTier: best.tierLabel,
      tierJump: best.tierNum - at.minTier,
      disciplineName: best.disciplineName,
      latestScore: Number(best.score.toFixed(2)),
      latestRank: best.rank,
      latestMedal: best.medal,
    });
  }
  stepUpPerformers.sort(
    (a, b) =>
      b.toYear - a.toYear ||
      b.tierJump - a.tierJump ||
      (a.latestRank ?? 99) - (b.latestRank ?? 99) ||
      b.latestScore - a.latestScore
  );

  return {
    availableYears,
    byYear,
    fastestClimbers,
    stepUpPerformers: stepUpPerformers.slice(0, 24),
    generatedAt: new Date().toISOString(),
  };
}

export const getRankingsDataset = unstable_cache(
  computeRankingsDataset,
  ["wushupath-rankings-dataset-v2"],
  { revalidate: 300, tags: ["rankings"] }
);

export async function getHomepageSpotlight() {
  const dataset = await getRankingsDataset();
  const latestYear = dataset.availableYears[0] ?? 2026;
  const bucket = dataset.byYear[latestYear];

  // Aggregate across tracks per athlete for overall top 4 medalists
  const agg = new Map<
    string,
    {
      handle: string;
      fullName: string;
      schoolName: string;
      schoolSlug: string | null;
      gold: number;
      silver: number;
      bronze: number;
      bestScore: number;
    }
  >();
  for (const row of bucket?.leaders ?? []) {
    const cur = agg.get(row.handle);
    if (!cur) {
      agg.set(row.handle, {
        handle: row.handle,
        fullName: row.fullName,
        schoolName: row.schoolName,
        schoolSlug: row.schoolSlug,
        gold: row.gold,
        silver: row.silver,
        bronze: row.bronze,
        bestScore: row.bestScore,
      });
    } else {
      cur.gold += row.gold;
      cur.silver += row.silver;
      cur.bronze += row.bronze;
      cur.bestScore = Math.max(cur.bestScore, row.bestScore);
    }
  }
  const topLeaders = [...agg.values()]
    .sort(
      (a, b) =>
        b.gold - a.gold ||
        b.silver - a.silver ||
        b.bronze - a.bronze ||
        b.bestScore - a.bestScore
    )
    .slice(0, 4);

  return {
    latestYear,
    topLeaders,
    topClimbers: dataset.fastestClimbers.slice(0, 4),
  };
}

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  SAMPLE_ATHLETES,
  SAMPLE_COMPETITIONS,
  SCHOOL_STANDINGS_2026,
  type SampleAthlete,
  type SampleCompetition,
} from "./sample-data";

function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createSupabaseClient(url, anon, { auth: { persistSession: false } });
}

const ORG_TYPE_LABELS: Record<string, string> = {
  moe_primary: "MOE Primary",
  moe_secondary: "MOE Secondary",
  moe_jc_ci: "MOE JC / CI",
  tertiary: "Tertiary",
  private_academy: "Wushu Academy",
  community_club: "Community Club",
  national_team: "National Squad",
};

export function formatOrgType(raw?: string | null) {
  if (!raw) return "Club";
  return ORG_TYPE_LABELS[raw] ?? raw.replaceAll("_", " ");
}

export interface SiteStats {
  competitions: number;
  athletes: number;
  results: number;
}

export interface CompetitionSummary {
  slug: string;
  name: string;
  chineseName: string | null;
  organiser: string;
  year: number;
  dateRange: string;
  venue: string | null;
  status: "official" | "provisional" | "upcoming";
  sourceLabel: string | null;
  totalEntries: number;
  eventCount: number;
}

export interface ScorecardRow {
  id: string;
  rank: number | null;
  startOrder: number | null;
  athleteHandle: string;
  athleteName: string;
  chineseName: string | null;
  schoolName: string;
  schoolShort: string;
  medal?: "gold" | "silver" | "bronze";
  scoreA: string | null;
  scoreB: string | null;
  scoreC: string | null;
  deduction: string | null;
  finalScore: string | null;
  status: string;
}

export interface CompetitionDetail extends CompetitionSummary {
  events: Array<{
    id: string;
    slug: string;
    name: string;
    chineseName: string | null;
    division: string;
    gender: string;
    scheduledDate: string | null;
    sessionLabel: string | null;
    entryCount: number;
  }>;
  activeEvent: {
    id: string;
    slug: string;
    name: string;
    chineseName: string | null;
    division: string;
    gender: string;
    scheduledDate: string | null;
    sessionLabel: string | null;
    entryCount: number;
    results: ScorecardRow[];
  } | null;
}

export interface SchoolStanding {
  school: string;
  short: string;
  gold: number;
  silver: number;
  bronze: number;
}

export interface AthleteCardSummary {
  handle: string;
  fullName: string;
  chineseName: string | null;
  schoolName: string;
  schoolType: string;
  goldCount?: number;
  silverCount?: number;
  bronzeCount?: number;
  bestScore?: string | null;
  topDiscipline?: string | null;
}

export interface AthleteProfileDetail extends Omit<SampleAthlete, "history"> {
  history: Array<
    SampleAthlete["history"][number] & {
      eventSlug?: string;
    }
  >;
}

function formatDateRange(start: string, end: string | null) {
  const fmt = (iso: string) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-SG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  if (!end || end === start) return fmt(start);
  return `${fmt(start)} – ${fmt(end)}`;
}

function mapStatus(s: string): "official" | "provisional" | "upcoming" {
  if (s === "official") return "official";
  if (s === "provisional" || s === "in_progress") return "provisional";
  return "upcoming";
}

export async function getSiteStats(): Promise<SiteStats> {
  const sb = getPublicClient();
  if (!sb) {
    return {
      competitions: SAMPLE_COMPETITIONS.length,
      athletes: SAMPLE_ATHLETES.length,
      results: 1753,
    };
  }
  const [c, a, r] = await Promise.all([
    sb.from("competitions").select("id", { count: "exact", head: true }),
    sb.from("athletes").select("id", { count: "exact", head: true }),
    sb.from("results").select("id", { count: "exact", head: true }),
  ]);
  return {
    competitions: c.count ?? 0,
    athletes: a.count ?? 0,
    results: r.count ?? 0,
  };
}

export async function getCompetitions(): Promise<CompetitionSummary[]> {
  const sb = getPublicClient();
  if (!sb) return SAMPLE_COMPETITIONS;

  const { data: comps, error } = await sb
    .from("competitions")
    .select(
      "id, slug, name, chinese_name, organiser, year, start_date, end_date, venue, status, source_label, events(entry_count)"
    )
    .order("start_date", { ascending: false });

  if (error || !comps || comps.length === 0) return SAMPLE_COMPETITIONS;

  return comps.map((c) => {
    const evs = (c.events as Array<{ entry_count: number }>) || [];
    return {
      slug: c.slug,
      name: c.name,
      chineseName: c.chinese_name,
      organiser: c.organiser,
      year: c.year,
      dateRange: formatDateRange(c.start_date, c.end_date),
      venue: c.venue,
      status: mapStatus(c.status),
      sourceLabel: c.source_label,
      eventCount: evs.length,
      totalEntries: evs.reduce((sum, e) => sum + (e.entry_count || 0), 0),
    };
  });
}

export async function getCompetitionDetail(
  slug: string,
  eventSlug?: string
): Promise<CompetitionDetail | null> {
  const sb = getPublicClient();
  if (!sb) {
    const sample: SampleCompetition | undefined = SAMPLE_COMPETITIONS.find(
      (c) => c.slug === slug
    );
    if (!sample) return null;
    const active =
      sample.events.find((e) => e.slug === eventSlug) ?? sample.events[0] ?? null;
    return {
      ...sample,
      events: sample.events.map((e) => ({
        id: e.slug,
        slug: e.slug,
        name: e.name,
        chineseName: e.chineseName,
        division: e.division,
        gender: e.gender,
        scheduledDate: e.scheduledDate,
        sessionLabel: e.sessionLabel,
        entryCount: e.entryCount,
      })),
      activeEvent: active
        ? {
            id: active.slug,
            slug: active.slug,
            name: active.name,
            chineseName: active.chineseName,
            division: active.division,
            gender: active.gender,
            scheduledDate: active.scheduledDate,
            sessionLabel: active.sessionLabel,
            entryCount: active.entryCount,
            results: active.results.map((r) => ({
              id: r.id,
              rank: r.rank,
              startOrder: r.rank,
              athleteHandle: r.athleteHandle,
              athleteName: r.athleteName,
              chineseName: r.chineseName ?? null,
              schoolName: r.schoolName,
              schoolShort: r.schoolShort,
              medal: r.medal,
              scoreA: r.scoreA,
              scoreB: r.scoreB,
              scoreC: r.scoreC,
              deduction: r.deduction,
              finalScore: r.finalScore,
              status: r.status,
            })),
          }
        : null,
    };
  }

  const { data: comp } = await sb
    .from("competitions")
    .select(
      "id, slug, name, chinese_name, organiser, year, start_date, end_date, venue, status, source_label"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!comp) return null;

  const { data: evRows } = await sb
    .from("events")
    .select(
      "id, slug, name, division, gender, scheduled_date, session_label, entry_count, disciplines(chinese_name)"
    )
    .eq("competition_id", comp.id)
    .order("scheduled_date", { ascending: true })
    .order("name", { ascending: true });

  const events = (evRows || []).map((e) => {
    const disc = Array.isArray(e.disciplines) ? e.disciplines[0] : e.disciplines;
    return {
      id: e.id,
      slug: e.slug,
      name: e.name,
      chineseName: (disc as { chinese_name?: string } | null)?.chinese_name ?? null,
      division: e.division,
      gender: e.gender,
      scheduledDate: e.scheduled_date,
      sessionLabel: e.session_label,
      entryCount: e.entry_count,
    };
  });

  const selected = events.find((e) => e.slug === eventSlug) ?? events[0] ?? null;
  let activeEvent: CompetitionDetail["activeEvent"] = null;

  if (selected) {
    const { data: resRows } = await sb
      .from("results")
      .select(
        "id, rank, start_order, medal, status, score_a, score_b, score_c, deduction, final_score, raw_school_name, athletes(handle, full_name, chinese_name), schools_clubs(name, short_name)"
      )
      .eq("event_id", selected.id)
      .order("rank", { ascending: true, nullsFirst: false })
      .order("start_order", { ascending: true });

    activeEvent = {
      ...selected,
      results: (resRows || []).map((r) => {
        const ath = Array.isArray(r.athletes) ? r.athletes[0] : r.athletes;
        const club = Array.isArray(r.schools_clubs)
          ? r.schools_clubs[0]
          : r.schools_clubs;
        const clubObj = club as { name?: string; short_name?: string } | null;
        const athObj = ath as {
          handle: string;
          full_name: string;
          chinese_name?: string | null;
        } | null;
        return {
          id: r.id,
          rank: r.rank,
          startOrder: r.start_order,
          athleteHandle: athObj?.handle ?? "",
          athleteName: athObj?.full_name ?? "Unknown",
          chineseName: athObj?.chinese_name ?? null,
          schoolName: clubObj?.name ?? r.raw_school_name ?? "Independent",
          schoolShort:
            clubObj?.short_name ?? clubObj?.name ?? r.raw_school_name ?? "—",
          medal:
            r.medal === "gold" || r.medal === "silver" || r.medal === "bronze"
              ? r.medal
              : undefined,
          scoreA: r.score_a ? Number(r.score_a).toFixed(3) : null,
          scoreB: r.score_b ? Number(r.score_b).toFixed(3) : null,
          scoreC: r.score_c ? Number(r.score_c).toFixed(3) : null,
          deduction: r.deduction ? Number(r.deduction).toFixed(3) : null,
          finalScore: r.final_score ? Number(r.final_score).toFixed(3) : null,
          status: r.status,
        };
      }),
    };
  }

  return {
    slug: comp.slug,
    name: comp.name,
    chineseName: comp.chinese_name,
    organiser: comp.organiser,
    year: comp.year,
    dateRange: formatDateRange(comp.start_date, comp.end_date),
    venue: comp.venue,
    status: mapStatus(comp.status),
    sourceLabel: comp.source_label,
    eventCount: events.length,
    totalEntries: events.reduce((s, e) => s + (e.entryCount || 0), 0),
    events,
    activeEvent,
  };
}

export async function getTopClubStandings(): Promise<{
  title: string;
  standings: SchoolStanding[];
}> {
  const sb = getPublicClient();
  if (!sb) {
    return {
      title: "2026 NSG Sec/JC school medal tally",
      standings: SCHOOL_STANDINGS_2026,
    };
  }

  const { data: rows } = await sb
    .from("results")
    .select("medal, schools_clubs(name, short_name)")
    .in("medal", ["gold", "silver", "bronze"]);

  if (!rows || rows.length === 0) {
    return {
      title: "2026 NSG Sec/JC school medal tally",
      standings: SCHOOL_STANDINGS_2026,
    };
  }

  const tally = new Map<string, SchoolStanding>();
  for (const r of rows) {
    const club = Array.isArray(r.schools_clubs)
      ? r.schools_clubs[0]
      : r.schools_clubs;
    const clubObj = club as { name?: string; short_name?: string } | null;
    if (!clubObj?.name) continue;
    const cur = tally.get(clubObj.name) ?? {
      school: clubObj.name,
      short: clubObj.short_name || clubObj.name,
      gold: 0,
      silver: 0,
      bronze: 0,
    };
    if (r.medal === "gold") cur.gold++;
    else if (r.medal === "silver") cur.silver++;
    else if (r.medal === "bronze") cur.bronze++;
    tally.set(clubObj.name, cur);
  }

  const sorted = [...tally.values()]
    .sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze)
    .slice(0, 8);

  return {
    title: "All-time club & school medal tally",
    standings: sorted,
  };
}

export async function searchAthletes(
  query: string,
  limit = 48
): Promise<AthleteCardSummary[]> {
  const sb = getPublicClient();
  const needle = query.trim();
  if (!sb) {
    const low = needle.toLowerCase();
    const list = low
      ? SAMPLE_ATHLETES.filter((a) =>
          [a.fullName, a.chineseName, a.schoolName].some((f) =>
            f.toLowerCase().includes(low)
          )
        )
      : SAMPLE_ATHLETES;
    return list.map((a) => ({
      handle: a.handle,
      fullName: a.fullName,
      chineseName: a.chineseName,
      schoolName: a.schoolName,
      schoolType: a.schoolType,
    }));
  }

  if (needle) {
    // Search by athlete name OR matching school/club name
    const { data: matchingClubs } = await sb
      .from("schools_clubs")
      .select("id")
      .ilike("name", `%${needle}%`)
      .limit(20);

    const clubIds = (matchingClubs || []).map((c) => c.id);
    const orParts = [
      `full_name.ilike.%${needle}%`,
      `chinese_name.ilike.%${needle}%`,
    ];
    if (clubIds.length > 0) {
      orParts.push(`current_school_club_id.in.(${clubIds.join(",")})`);
    }

    const { data } = await sb
      .from("athletes")
      .select("handle, full_name, chinese_name, schools_clubs(name, org_type)")
      .or(orParts.join(","))
      .order("full_name", { ascending: true })
      .limit(limit);

    return (data || []).map((a) => {
      const club = Array.isArray(a.schools_clubs)
        ? a.schools_clubs[0]
        : a.schools_clubs;
      const clubObj = club as { name?: string; org_type?: string } | null;
      return {
        handle: a.handle,
        fullName: a.full_name,
        chineseName: a.chinese_name as string | null,
        schoolName: clubObj?.name ?? "Independent",
        schoolType: formatOrgType(clubObj?.org_type),
      };
    });
  }

  const { data } = await sb
    .from("athletes")
    .select("handle, full_name, chinese_name, schools_clubs(name, org_type)")
    .order("full_name", { ascending: true })
    .limit(limit);

  return (data || []).map((a) => {
    const club = Array.isArray(a.schools_clubs)
      ? a.schools_clubs[0]
      : a.schools_clubs;
    const clubObj = club as { name?: string; org_type?: string } | null;
    return {
      handle: a.handle,
      fullName: a.full_name,
      chineseName: a.chinese_name as string | null,
      schoolName: clubObj?.name ?? "Independent",
      schoolType: formatOrgType(clubObj?.org_type),
    };
  });
}

export async function getFeaturedAthletes(
  count = 3
): Promise<AthleteCardSummary[]> {
  const sb = getPublicClient();
  if (!sb) {
    return SAMPLE_ATHLETES.slice(0, count).map((a) => ({
      handle: a.handle,
      fullName: a.fullName,
      chineseName: a.chineseName,
      schoolName: a.schoolName,
      schoolType: a.schoolType,
      goldCount: a.history.filter((h) => h.medal === "gold").length,
      silverCount: a.history.filter((h) => h.medal === "silver").length,
      bronzeCount: a.history.filter((h) => h.medal === "bronze").length,
      bestScore: a.personalBests[0]?.score ?? null,
      topDiscipline: a.personalBests[0]?.discipline ?? null,
    }));
  }

  // Pull top medal-winning individual results (excluding group events where name == school)
  const { data } = await sb
    .from("results")
    .select(
      "medal, final_score, athletes(handle, full_name, chinese_name, schools_clubs(name, org_type)), events(disciplines(name, category))"
    )
    .in("medal", ["gold", "silver", "bronze"])
    .not("final_score", "is", null)
    .order("final_score", { ascending: false })
    .limit(120);

  const byHandle = new Map<string, AthleteCardSummary>();
  for (const r of data || []) {
    const ath = (Array.isArray(r.athletes) ? r.athletes[0] : r.athletes) as {
      handle?: string;
      full_name?: string;
      chinese_name?: string | null;
      schools_clubs?:
        | { name?: string; org_type?: string }
        | Array<{ name?: string; org_type?: string }>;
    } | null;
    const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
      disciplines?:
        | { name?: string; category?: string }
        | Array<{ name?: string; category?: string }>;
    } | null;
    const disc = ev
      ? Array.isArray(ev.disciplines)
        ? ev.disciplines[0]
        : ev.disciplines
      : null;

    if (!ath?.handle || !ath.full_name || disc?.category === "group") continue;
    const club = ath.schools_clubs
      ? Array.isArray(ath.schools_clubs)
        ? ath.schools_clubs[0]
        : ath.schools_clubs
      : null;

    const existing = byHandle.get(ath.handle) ?? {
      handle: ath.handle,
      fullName: ath.full_name,
      chineseName: ath.chinese_name ?? null,
      schoolName: club?.name ?? "Independent",
      schoolType: formatOrgType(club?.org_type),
      goldCount: 0,
      silverCount: 0,
      bronzeCount: 0,
      bestScore: r.final_score ? Number(r.final_score).toFixed(3) : null,
      topDiscipline: disc?.name ?? null,
    };

    if (r.medal === "gold") existing.goldCount = (existing.goldCount ?? 0) + 1;
    else if (r.medal === "silver")
      existing.silverCount = (existing.silverCount ?? 0) + 1;
    else if (r.medal === "bronze")
      existing.bronzeCount = (existing.bronzeCount ?? 0) + 1;

    byHandle.set(ath.handle, existing);
  }

  return [...byHandle.values()]
    .sort(
      (a, b) =>
        (b.goldCount ?? 0) - (a.goldCount ?? 0) ||
        (b.silverCount ?? 0) - (a.silverCount ?? 0) ||
        Number(b.bestScore ?? 0) - Number(a.bestScore ?? 0)
    )
    .slice(0, count);
}

export async function getAthleteProfile(
  handle: string
): Promise<AthleteProfileDetail | null> {
  const sb = getPublicClient();
  if (!sb) {
    return SAMPLE_ATHLETES.find((a) => a.handle === handle) ?? null;
  }

  const { data: ath } = await sb
    .from("athletes")
    .select(
      "id, handle, full_name, chinese_name, cohort_year, is_national_squad, claimed_by_user_id, schools_clubs(name, org_type)"
    )
    .eq("handle", handle)
    .maybeSingle();

  if (!ath) return null;

  const { data: resRows } = await sb
    .from("results")
    .select(
      "rank, medal, score_a, score_b, score_c, final_score, status, events(slug, name, division, disciplines(name, chinese_name, family), competitions(slug, name, year))"
    )
    .eq("athlete_id", ath.id);

  const club = Array.isArray(ath.schools_clubs)
    ? ath.schools_clubs[0]
    : ath.schools_clubs;
  const clubObj = club as { name?: string; org_type?: string } | null;

  const history: AthleteProfileDetail["history"] = [];
  const pbMap = new Map<string, SampleAthlete["personalBests"][number]>();
  const families = new Set<string>();

  for (const r of resRows || []) {
    const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
      slug: string;
      name: string;
      division: string;
      disciplines?:
        | { name: string; chinese_name?: string; family: string }
        | Array<{ name: string; chinese_name?: string; family: string }>;
      competitions?:
        | { slug: string; name: string; year: number }
        | Array<{ slug: string; name: string; year: number }>;
    } | null;
    if (!ev) continue;
    const disc = Array.isArray(ev.disciplines)
      ? ev.disciplines[0]
      : ev.disciplines;
    const comp = Array.isArray(ev.competitions)
      ? ev.competitions[0]
      : ev.competitions;
    if (disc?.family) families.add(disc.family);

    const finalStr = r.final_score ? Number(r.final_score).toFixed(3) : "—";
    history.push({
      year: comp?.year ?? 2026,
      competitionSlug: comp?.slug ?? "",
      competitionName: comp?.name ?? "Competition",
      eventSlug: ev.slug,
      eventName: ev.name,
      division: ev.division,
      rank: r.rank ?? 0,
      medal:
        r.medal === "gold" || r.medal === "silver" || r.medal === "bronze"
          ? r.medal
          : undefined,
      scoreA: r.score_a ? Number(r.score_a).toFixed(3) : "—",
      scoreB: r.score_b ? Number(r.score_b).toFixed(3) : "—",
      scoreC: r.score_c ? Number(r.score_c).toFixed(3) : "—",
      finalScore: finalStr,
    });

    if (r.final_score && disc?.name) {
      const prev = pbMap.get(disc.name);
      if (!prev || Number(r.final_score) > Number(prev.score)) {
        pbMap.set(disc.name, {
          discipline: disc.name,
          chineseName: disc.chinese_name ?? "",
          score: Number(r.final_score).toFixed(3),
          competition: comp?.name ?? "",
          year: comp?.year ?? 2026,
        });
      }
    }
  }

  history.sort((a, b) => b.year - a.year || (a.rank || 999) - (b.rank || 999));

  return {
    handle: ath.handle,
    fullName: ath.full_name,
    chineseName: ath.chinese_name ?? "",
    schoolName: clubObj?.name ?? "Independent",
    schoolType: formatOrgType(clubObj?.org_type),
    cohort: ath.cohort_year ? String(ath.cohort_year) : "SG",
    isNationalSquad: ath.is_national_squad,
    claimed: Boolean(ath.claimed_by_user_id),
    primaryDisciplines: [...families],
    personalBests: [...pbMap.values()].sort(
      (a, b) => Number(b.score) - Number(a.score)
    ),
    history,
  };
}

export async function getFeaturedAthlete(): Promise<AthleteProfileDetail> {
  const featuredList = await getFeaturedAthletes(1);
  if (featuredList[0]) {
    const profile = await getAthleteProfile(featuredList[0].handle);
    if (profile) return profile;
  }
  return SAMPLE_ATHLETES[0];
}

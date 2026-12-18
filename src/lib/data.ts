import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  SAMPLE_ATHLETES,
  SAMPLE_COMPETITIONS,
  SCHOOL_STANDINGS_2026,
  type SampleAthlete,
  type SampleCompetition,
} from "./sample-data";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createSupabaseClient(url, anon, { auth: { persistSession: false } });
}

/**
 * Sanitize user search input before interpolating into a PostgREST `.or()` filter expression
 * so commas, parentheses, and wildcard characters cannot break or inject filter clauses.
 */
function sanitizePostgrestPattern(raw: string): string {
  return raw
    .trim()
    .replace(/[,()\\*]/g, " ")
    .replace(/[%_]/g, (m) => `\\${m}`)
    .replace(/\s+/g, " ")
    .trim();
}

export const ORG_TYPE_LABELS: Record<string, string> = {
  moe_primary: "MOE Primary",
  moe_secondary: "MOE Secondary",
  moe_jc_ci: "MOE JC / CI",
  tertiary: "Tertiary",
  private_academy: "Wushu Academy & Club",
  community_club: "Wushu Academy & Club",
  national_team: "National Squad",
};

export function formatOrgType(raw?: string | null) {
  if (!raw) return "Club";
  return ORG_TYPE_LABELS[raw] ?? raw.replaceAll("_", " ");
}

export function formatYearSpan(years: number[]): string {
  const uniq = [...new Set(years)].sort((a, b) => a - b);
  if (uniq.length === 0) return "";
  if (uniq.length === 1) return String(uniq[0]);
  const first = uniq[0];
  const last = uniq[uniq.length - 1];
  // Check if contiguous
  if (last - first === uniq.length - 1) return `${first}–${last}`;
  return uniq.join(", ");
}

/**
 * Group-event scorecards in NSG/SNWC list the school/team entry in the Name column
 * (e.g. "Bukit Panjang Primary School Snrb", "Maha Bodhi School Jnrb", or the school name itself).
 * Keep them on Group Event scorecards, but exclude them from individual athlete rosters/directories.
 */
export function isTeamPlaceholderName(fullName: string, schoolName?: string | null): boolean {
  const n = fullName.trim();
  if (!n) return true;
  if (/\b(jnrb|jnrg|snrb|snrg)\b/i.test(n)) return true;
  if (/\b(primary school|secondary school|high school|junior college|girls' school|boys' school|public school|institution)\b/i.test(n)) {
    return true;
  }
  if (schoolName && n.toLowerCase() === schoolName.trim().toLowerCase()) return true;
  return false;
}

/**
 * Determine routine tier rank on the Singapore Wushu progression ladder:
 * 3-Duan / 4-Duan / 5-Duan / Elementary -> 1st Int. -> 2nd/3rd Int. / 24/32/42-Form -> Optional
 */
function routineTierInfo(name: string): { tier: string; rank: number } {
  const low = name.toLowerCase();
  if (low.includes("optional")) return { tier: "Optional (Zixuan)", rank: 6 };
  if (low.includes("3rd int")) return { tier: "3rd International", rank: 5 };
  if (low.includes("2nd int") || low.includes("42-form"))
    return { tier: "2nd Int. / 42-Form", rank: 4 };
  if (low.includes("1st int") || low.includes("32-form") || low.includes("24-form"))
    return { tier: "1st Int. / Compulsory", rank: 3 };
  if (low.includes("5-duan") || low.includes("4-duan"))
    return { tier: "4–5 Duan", rank: 2 };
  if (low.includes("3-duan") || low.includes("elementary"))
    return { tier: "Elementary / 3-Duan", rank: 1 };
  if (low.includes("group") || low.includes("duilian"))
    return { tier: "Team / Duilian", rank: 0 };
  return { tier: "Competition Routine", rank: 2 };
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
  sourceUrl?: string | null;
  lastImportedAt?: string | null;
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
  schoolSlug: string | null;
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

export interface CompetitionEventItem {
  id: string;
  slug: string;
  name: string;
  chineseName: string | null;
  division: string;
  gender: string;
  scheduledDate: string | null;
  sessionLabel: string | null;
  entryCount: number;
}

export interface CompetitionDetail extends CompetitionSummary {
  events: CompetitionEventItem[];
  activeEvent:
    | (CompetitionEventItem & {
        results: ScorecardRow[];
      })
    | null;
}

export interface SchoolStanding {
  slug: string | null;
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
  schoolSlug: string | null;
  schoolName: string;
  schoolType: string;
  goldCount?: number;
  silverCount?: number;
  bronzeCount?: number;
  bestScore?: string | null;
  topDiscipline?: string | null;
}

export interface AthleteSearchResult {
  athletes: AthleteCardSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  error: string | null;
}

export interface AthleteAffiliation {
  slug: string | null;
  name: string;
  orgType: string;
  years: number[];
  eventCount: number;
}

export interface DisciplineProgression {
  family: string;
  highestTier: string;
  bestScore: string;
  latestScore: string;
  earliestScore: string;
  earliestRoutine: string;
  latestRoutine: string;
  routineChanged: boolean;
  /** Delta only when comparing the exact same routine; null if routine changed */
  delta: number | null;
  entriesCount: number;
}

export interface AthleteProfileDetail extends Omit<SampleAthlete, "history" | "cohort"> {
  cohortYear: number | null;
  bio: string | null;
  currentSchoolSlug: string | null;
  affiliations: AthleteAffiliation[];
  disciplineProgressions: DisciplineProgression[];
  history: Array<
    SampleAthlete["history"][number] & {
      eventDate?: string;
      routineName?: string;
      eventSlug?: string;
      schoolName?: string;
      schoolSlug?: string | null;
      family?: string;
      fieldSize?: number;
      fieldMedian?: string;
      topPercent?: number;
    }
  >;
}

export interface ClubDirectoryItem {
  slug: string;
  name: string;
  chineseName: string | null;
  orgType: string;
  orgTypeRaw: string;
  region: string | null;
}

export interface ClubRosterAthlete {
  handle: string;
  fullName: string;
  chineseName: string | null;
  cohortYear: number | null;
  years: number[];
  eventCount: number;
  gold: number;
  silver: number;
  bronze: number;
  bestScore: string | null;
}

export interface ClubGroupResult {
  id: string;
  year: number;
  competitionSlug: string;
  competitionName: string;
  eventSlug: string;
  eventName: string;
  division: string;
  rank: number | null;
  medal?: "gold" | "silver" | "bronze";
  finalScore: string | null;
}

export interface ClubProfileDetail {
  slug: string;
  name: string;
  shortName: string | null;
  chineseName: string | null;
  orgType: string;
  orgTypeRaw: string;
  region: string | null;
  websiteUrl: string | null;
  medals: { gold: number; silver: number; bronze: number };
  coaches: Array<{
    id: string;
    displayName: string;
    athleteCount: number;
  }>;
  yearsActive: number[];
  competitions: Array<{ slug: string; name: string; year: number }>;
  groupResults: ClubGroupResult[];
  athletes: ClubRosterAthlete[];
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

/**
 * Normalize division labels so filters stay clean across NSG & SNWC
 */
export function normalizeDivisionBucket(division: string): string {
  const d = division.trim();
  const low = d.toLowerCase();
  if (low.includes("a division")) return "A Division";
  if (low.includes("b division")) return "B Division";
  if (low.includes("c division")) return "C Division";
  if (low.includes("young children")) return "Young Children";
  if (low.includes("children")) return "Children";
  if (low.includes("teenage")) return "Teenage";
  if (low.includes("middle")) return "Middle-Age";
  if (low.includes("elderly")) return "Elderly";
  if (low.includes("senior boys") || low.includes("senior girls"))
    return "Senior (Primary)";
  if (low.includes("senior")) return "Senior";
  if (low.includes("youth") && low.includes("junior")) return "Youth & Junior";
  if (low.includes("youth")) return "Youth";
  if (low.includes("junior")) return "Junior";
  if (low.includes("open")) return "Open";
  return d || "Open";
}

export async function getSiteStats(): Promise<SiteStats> {
  const sb = getPublicClient();
  if (!sb) {
    if (IS_DEMO_MODE) {
      return {
        competitions: SAMPLE_COMPETITIONS.length,
        athletes: SAMPLE_ATHLETES.length,
        results: 1753,
      };
    }
    return { competitions: 0, athletes: 0, results: 0 };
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
  if (!sb) return IS_DEMO_MODE ? SAMPLE_COMPETITIONS : [];

  const { data: comps, error } = await sb
    .from("competitions")
    .select(
      "id, slug, name, chinese_name, organiser, year, start_date, end_date, venue, status, source_label, source_url, last_imported_at, events(entry_count)"
    )
    .order("start_date", { ascending: false });

  if (error || !comps) return [];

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
      sourceUrl: c.source_url ?? null,
      lastImportedAt: c.last_imported_at ?? null,
      eventCount: evs.length,
      totalEntries: evs.reduce((sum, e) => sum + (e.entry_count || 0), 0),
    };
  });
}

export type EventCategoryFilter =
  | "barehand"
  | "short_weapon"
  | "long_weapon"
  | "taiji"
  | "group";

export function matchesEventCategory(
  eventName: string,
  category: EventCategoryFilter
): boolean {
  const lower = eventName.toLowerCase();
  const isGroup =
    /\b(group|duilian|choreographed sparring)\b/.test(lower);
  const isTaiji = /\btaiji/.test(lower);
  const isShortWeapon =
    /(daoshu|broadsword|jianshu|\bsword\b|nandao|nan dao|taijijian|taiji sword|taijishan|taiji fan|short weapon|double weapon)/.test(
      lower
    );
  const isLongWeapon =
    /(qiangshu|spear|gunshu|cudgel|nangun|nan gun|long weapon|soft weapon)/.test(
      lower
    );

  switch (category) {
    case "group":
      return isGroup;
    case "taiji":
      return isTaiji && !isGroup;
    case "short_weapon":
      return isShortWeapon && !isGroup;
    case "long_weapon":
      return isLongWeapon && !isGroup;
    case "barehand":
      return !isGroup && !isShortWeapon && !isLongWeapon;
    default:
      return true;
  }
}

export async function getCompetitionDetail(
  slug: string,
  eventSlug?: string,
  filters?: { gender?: string; division?: string; category?: string }
): Promise<CompetitionDetail | null> {
  const sb = getPublicClient();
  if (!sb) {
    if (!IS_DEMO_MODE) return null;
    const sample: SampleCompetition | undefined = SAMPLE_COMPETITIONS.find(
      (c) => c.slug === slug
    );
    if (!sample) return null;
    const events: CompetitionEventItem[] = sample.events.map((e) => ({
      id: e.slug,
      slug: e.slug,
      name: e.name,
      chineseName: e.chineseName,
      division: e.division,
      gender: e.gender.toLowerCase(),
      scheduledDate: e.scheduledDate,
      sessionLabel: e.sessionLabel,
      entryCount: e.entryCount,
    }));
    const filtered = events.filter((e) => {
      if (filters?.gender && e.gender !== filters.gender) return false;
      if (
        filters?.division &&
        normalizeDivisionBucket(e.division) !== filters.division
      )
        return false;
      if (
        filters?.category &&
        !matchesEventCategory(e.name, filters.category as EventCategoryFilter)
      )
        return false;
      return true;
    });
    const active =
      sample.events.find((e) => e.slug === eventSlug) ??
      sample.events.find((e) => e.slug === filtered[0]?.slug) ??
      null;
    return {
      ...sample,
      sourceUrl: null,
      lastImportedAt: null,
      events,
      activeEvent: active
        ? {
            id: active.slug,
            slug: active.slug,
            name: active.name,
            chineseName: active.chineseName,
            division: active.division,
            gender: active.gender.toLowerCase(),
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
              schoolSlug: r.schoolSlug,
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
      "id, slug, name, chinese_name, organiser, year, start_date, end_date, venue, status, source_label, source_url, last_imported_at"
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

  const events: CompetitionEventItem[] = (evRows || []).map((e) => {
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

  const filteredEvents = events.filter((e) => {
    if (filters?.gender && e.gender !== filters.gender) return false;
    if (
      filters?.division &&
      normalizeDivisionBucket(e.division) !== filters.division
    )
      return false;
    if (
      filters?.category &&
      !matchesEventCategory(e.name, filters.category as EventCategoryFilter)
    )
      return false;
    return true;
  });

  const selected =
    filteredEvents.find((e) => e.slug === eventSlug) ??
    filteredEvents[0] ??
    null;

  let activeEvent: CompetitionDetail["activeEvent"] = null;

  if (selected) {
    const { data: resRows } = await sb
      .from("results")
      .select(
        "id, rank, start_order, medal, status, score_a, score_b, score_c, deduction, final_score, raw_school_name, athletes(handle, full_name, chinese_name), schools_clubs(slug, name, short_name)"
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
        const clubObj = club as {
          slug?: string;
          name?: string;
          short_name?: string;
        } | null;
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
          schoolSlug: clubObj?.slug ?? null,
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
    sourceUrl: comp.source_url ?? null,
    lastImportedAt: comp.last_imported_at ?? null,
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
    if (IS_DEMO_MODE) {
      return {
        title: "2026 NSG Sec/JC school medal tally (Demo)",
        standings: SCHOOL_STANDINGS_2026.map((s) => ({ ...s, slug: null })),
      };
    }
    return { title: "All-time club & school medal tally", standings: [] };
  }

  const { data: rows, error } = await sb
    .from("v_club_medal_tally")
    .select("slug, name, short_name, gold, silver, bronze")
    .gt("total_medals", 0)
    .order("gold", { ascending: false })
    .order("silver", { ascending: false })
    .order("bronze", { ascending: false })
    .limit(8);

  if (error || !rows) {
    return { title: "All-time club & school medal tally", standings: [] };
  }

  return {
    title: "All-time club & school medal tally",
    standings: rows.map((r) => ({
      slug: r.slug ?? null,
      school: r.name,
      short: r.short_name || r.name,
      gold: Number(r.gold ?? 0),
      silver: Number(r.silver ?? 0),
      bronze: Number(r.bronze ?? 0),
    })),
  };
}

export async function searchAthletes(
  query: string,
  pageSize = 48,
  page = 1
): Promise<AthleteSearchResult> {
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.min(96, Math.max(12, Math.floor(pageSize)));
  const from = (safePage - 1) * safeSize;
  const to = from + safeSize - 1;

  const sb = getPublicClient();
  const needle = query.trim();
  if (!sb) {
    if (!IS_DEMO_MODE) {
      return {
        athletes: [],
        totalCount: 0,
        page: safePage,
        pageSize: safeSize,
        error: "Directory is temporarily unavailable.",
      };
    }
    const low = needle.toLowerCase();
    const list = low
      ? SAMPLE_ATHLETES.filter((a) =>
          [a.fullName, a.chineseName, a.schoolName].some((f) =>
            f.toLowerCase().includes(low)
          )
        )
      : SAMPLE_ATHLETES;
    return {
      athletes: list.slice(from, to + 1).map((a) => ({
        handle: a.handle,
        fullName: a.fullName,
        chineseName: a.chineseName,
        schoolSlug: null,
        schoolName: a.schoolName,
        schoolType: a.schoolType,
      })),
      totalCount: list.length,
      page: safePage,
      pageSize: safeSize,
      error: null,
    };
  }

  const sanitized = sanitizePostgrestPattern(needle);

  if (sanitized) {
    const { data: matchingClubs, error: clubErr } = await sb
      .from("schools_clubs")
      .select("id")
      .ilike("name", `%${sanitized}%`)
      .limit(25);

    if (clubErr) {
      return {
        athletes: [],
        totalCount: 0,
        page: safePage,
        pageSize: safeSize,
        error: "Search is temporarily unavailable. Please try again in a moment.",
      };
    }

    const clubIds = (matchingClubs || []).map((c) => c.id);
    const orParts = [
      `full_name.ilike.%${sanitized}%`,
      `chinese_name.ilike.%${sanitized}%`,
    ];
    if (clubIds.length > 0) {
      orParts.push(`current_school_club_id.in.(${clubIds.join(",")})`);
    }

    const { data, count, error } = await sb
      .from("athletes")
      .select(
        "handle, full_name, chinese_name, schools_clubs(slug, name, org_type)",
        { count: "exact" }
      )
      .or(orParts.join(","))
      .order("full_name", { ascending: true })
      .range(from, to);

    if (error) {
      return {
        athletes: [],
        totalCount: 0,
        page: safePage,
        pageSize: safeSize,
        error: "Search is temporarily unavailable. Please try again in a moment.",
      };
    }

    const athletes = (data || [])
      .map((a) => {
        const club = Array.isArray(a.schools_clubs)
          ? a.schools_clubs[0]
          : a.schools_clubs;
        const clubObj = club as {
          slug?: string;
          name?: string;
          org_type?: string;
        } | null;
        return {
          handle: a.handle,
          fullName: a.full_name,
          chineseName: a.chinese_name as string | null,
          schoolSlug: clubObj?.slug ?? null,
          schoolName: clubObj?.name ?? "Independent",
          schoolType: formatOrgType(clubObj?.org_type),
        };
      })
      .filter((a) => !isTeamPlaceholderName(a.fullName, a.schoolName));

    return {
      athletes,
      totalCount: count ?? athletes.length,
      page: safePage,
      pageSize: safeSize,
      error: null,
    };
  }

  const { data, count, error } = await sb
    .from("athletes")
    .select(
      "handle, full_name, chinese_name, schools_clubs(slug, name, org_type)",
      { count: "exact" }
    )
    .order("full_name", { ascending: true })
    .range(from, to);

  if (error) {
    return {
      athletes: [],
      totalCount: 0,
      page: safePage,
      pageSize: safeSize,
      error: "Athlete directory is temporarily unavailable. Please try again.",
    };
  }

  const athletes = (data || [])
    .map((a) => {
      const club = Array.isArray(a.schools_clubs)
        ? a.schools_clubs[0]
        : a.schools_clubs;
      const clubObj = club as {
        slug?: string;
        name?: string;
        org_type?: string;
      } | null;
      return {
        handle: a.handle,
        fullName: a.full_name,
        chineseName: a.chinese_name as string | null,
        schoolSlug: clubObj?.slug ?? null,
        schoolName: clubObj?.name ?? "Independent",
        schoolType: formatOrgType(clubObj?.org_type),
      };
    })
    .filter((a) => !isTeamPlaceholderName(a.fullName, a.schoolName));

  return {
    athletes,
    totalCount: count ?? athletes.length,
    page: safePage,
    pageSize: safeSize,
    error: null,
  };
}

export async function getFeaturedAthletes(
  count = 3
): Promise<AthleteCardSummary[]> {
  const sb = getPublicClient();
  if (!sb) {
    if (!IS_DEMO_MODE) return [];
    return SAMPLE_ATHLETES.slice(0, count).map((a) => ({
      handle: a.handle,
      fullName: a.fullName,
      chineseName: a.chineseName,
      schoolSlug: null,
      schoolName: a.schoolName,
      schoolType: a.schoolType,
      goldCount: a.history.filter((h) => h.medal === "gold").length,
      silverCount: a.history.filter((h) => h.medal === "silver").length,
      bronzeCount: a.history.filter((h) => h.medal === "bronze").length,
      bestScore: a.personalBests[0]?.score ?? null,
      topDiscipline: a.personalBests[0]?.discipline ?? null,
    }));
  }

  // Pull over-fetched candidates from complete SQL aggregate view, then filter out any team placeholders
  const { data, error } = await sb
    .from("v_athlete_medal_stats")
    .select(
      "handle, full_name, chinese_name, school_slug, school_name, school_org_type, gold, silver, bronze, best_score, top_discipline"
    )
    .gt("total_medals", 0)
    .order("gold", { ascending: false })
    .order("silver", { ascending: false })
    .order("best_score", { ascending: false, nullsFirst: false })
    .limit(count * 3);

  if (error || !data) return [];

  return data
    .filter((a) => !isTeamPlaceholderName(a.full_name, a.school_name))
    .slice(0, count)
    .map((a) => ({
      handle: a.handle,
      fullName: a.full_name,
      chineseName: a.chinese_name ?? null,
      schoolSlug: a.school_slug ?? null,
      schoolName: a.school_name ?? "Independent",
      schoolType: formatOrgType(a.school_org_type),
      goldCount: Number(a.gold ?? 0),
      silverCount: Number(a.silver ?? 0),
      bronzeCount: Number(a.bronze ?? 0),
      bestScore: a.best_score ? Number(a.best_score).toFixed(3) : null,
      topDiscipline: a.top_discipline ?? null,
    }));
}

export async function getAthleteProfile(
  handle: string
): Promise<AthleteProfileDetail | null> {
  const sb = getPublicClient();
  if (!sb) {
    if (!IS_DEMO_MODE) return null;
    const sample = SAMPLE_ATHLETES.find((a) => a.handle === handle);
    if (!sample) return null;
    return {
      ...sample,
      cohortYear: sample.cohort ? Number(sample.cohort) || null : null,
      bio: null,
      currentSchoolSlug: null,
      affiliations: [
        {
          slug: null,
          name: sample.schoolName,
          orgType: sample.schoolType,
          years: [...new Set(sample.history.map((h) => h.year))],
          eventCount: sample.history.length,
        },
      ],
      disciplineProgressions: [],
    };
  }

  const { data: ath } = await sb
    .from("athletes")
    .select(
      "id, handle, full_name, chinese_name, cohort_year, bio, is_national_squad, claimed_by_user_id, schools_clubs(slug, name, org_type)"
    )
    .eq("handle", handle)
    .maybeSingle();

  if (!ath) return null;

  const { data: resRows } = await sb
    .from("results")
    .select(
      "event_id, rank, medal, score_a, score_b, score_c, final_score, status, raw_school_name, schools_clubs(slug, name, org_type), events(slug, name, division, scheduled_date, disciplines(name, chinese_name, family), competitions(slug, name, year, start_date))"
    )
    .eq("athlete_id", ath.id);

  // Fetch field score distributions for all events this athlete competed in (single compact query)
  const eventIds = [
    ...new Set(
      (resRows || [])
        .map((r) => (r as { event_id?: string }).event_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const eventFieldStats = new Map<string, { size: number; median: string }>();
  if (eventIds.length > 0) {
    const { data: fieldRows } = await sb
      .from("results")
      .select("event_id, final_score")
      .in("event_id", eventIds)
      .eq("status", "scored")
      .not("final_score", "is", null);

    const grouped = new Map<string, number[]>();
    for (const fr of fieldRows || []) {
      const eid = fr.event_id as string;
      const sc = Number(fr.final_score);
      if (Number.isNaN(sc)) continue;
      const arr = grouped.get(eid) ?? [];
      arr.push(sc);
      grouped.set(eid, arr);
    }
    for (const [eid, arr] of grouped.entries()) {
      arr.sort((x, y) => x - y);
      const n = arr.length;
      if (n === 0) continue;
      const mid = Math.floor(n / 2);
      const med = n % 2 === 1 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
      eventFieldStats.set(eid, { size: n, median: med.toFixed(2) });
    }
  }

  const curClub = Array.isArray(ath.schools_clubs)
    ? ath.schools_clubs[0]
    : ath.schools_clubs;
  const curClubObj = curClub as {
    slug?: string;
    name?: string;
    org_type?: string;
  } | null;

  const history: AthleteProfileDetail["history"] = [];
  const pbMap = new Map<string, SampleAthlete["personalBests"][number]>();
  const families = new Set<string>();
  const affMap = new Map<string, AthleteAffiliation>();
  const progBuckets = new Map<
    string,
    Array<{
      year: number;
      dateKey: string;
      score: number;
      routine: string;
      tierRank: number;
      tierLabel: string;
    }>
  >();

  for (const r of resRows || []) {
    const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
      slug: string;
      name: string;
      division: string;
      scheduled_date?: string | null;
      disciplines?:
        | { name: string; chinese_name?: string; family: string }
        | Array<{ name: string; chinese_name?: string; family: string }>;
      competitions?:
        | { slug: string; name: string; year: number; start_date?: string }
        | Array<{ slug: string; name: string; year: number; start_date?: string }>;
    } | null;
    if (!ev) continue;
    const disc = Array.isArray(ev.disciplines)
      ? ev.disciplines[0]
      : ev.disciplines;
    const comp = Array.isArray(ev.competitions)
      ? ev.competitions[0]
      : ev.competitions;
    const resClub = Array.isArray(r.schools_clubs)
      ? r.schools_clubs[0]
      : r.schools_clubs;
    const resClubObj = resClub as {
      slug?: string;
      name?: string;
      org_type?: string;
    } | null;

    const year = comp?.year ?? 2026;
    if (disc?.family) families.add(disc.family);

    // Track school/club affiliations with years represented
    const affName = resClubObj?.name ?? r.raw_school_name ?? null;
    if (affName) {
      const affKey = resClubObj?.slug ?? affName.toLowerCase();
      const curAff: AthleteAffiliation = affMap.get(affKey) ?? {
        slug: resClubObj?.slug ?? null,
        name: affName,
        orgType: formatOrgType(resClubObj?.org_type),
        years: [],
        eventCount: 0,
      };
      if (!curAff.years.includes(year)) curAff.years.push(year);
      curAff.eventCount++;
      affMap.set(affKey, curAff);
    }

    const finalStr = r.final_score ? Number(r.final_score).toFixed(3) : "—";
    const eventDate = ev.scheduled_date ?? comp?.start_date ?? `${year}-01-01`;
    const eventId = (r as { event_id?: string }).event_id;
    const fStats = eventId ? eventFieldStats.get(eventId) : undefined;
    const rankNum = r.rank ?? 0;
    const topPercent =
      fStats && fStats.size >= 5 && rankNum > 0 && r.final_score
        ? Math.min(100, Math.max(1, Math.round((rankNum / fStats.size) * 100)))
        : undefined;
    history.push({
      year,
      eventDate,
      routineName: disc?.name ?? ev.name,
      competitionSlug: comp?.slug ?? "",
      competitionName: comp?.name ?? "Competition",
      eventSlug: ev.slug,
      eventName: ev.name,
      division: ev.division,
      rank: rankNum,
      medal:
        r.medal === "gold" || r.medal === "silver" || r.medal === "bronze"
          ? r.medal
          : undefined,
      scoreA: r.score_a ? Number(r.score_a).toFixed(3) : "—",
      scoreB: r.score_b ? Number(r.score_b).toFixed(3) : "—",
      scoreC: r.score_c ? Number(r.score_c).toFixed(3) : "—",
      finalScore: finalStr,
      schoolName: affName ?? undefined,
      schoolSlug: resClubObj?.slug ?? null,
      family: disc?.family,
      fieldSize: fStats?.size,
      fieldMedian: fStats?.median,
      topPercent,
    });

    if (r.final_score && disc?.name) {
      const numScore = Number(r.final_score);
      const prev = pbMap.get(disc.name);
      if (!prev || numScore > Number(prev.score)) {
        pbMap.set(disc.name, {
          discipline: disc.name,
          chineseName: disc.chinese_name ?? "",
          score: numScore.toFixed(3),
          competition: comp?.name ?? "",
          year,
        });
      }

      if (disc.family && disc.family !== "Group") {
        const tier = routineTierInfo(disc.name);
        const list = progBuckets.get(disc.family) ?? [];
        list.push({
          year,
          dateKey: eventDate,
          score: numScore,
          routine: disc.name,
          tierRank: tier.rank,
          tierLabel: tier.tier,
        });
        progBuckets.set(disc.family, list);
      }
    }
  }

  // Sort strictly chronologically newest -> oldest (then rank ascending on same date)
  history.sort(
    (a, b) =>
      (b.eventDate ?? `${b.year}-01-01`).localeCompare(
        a.eventDate ?? `${a.year}-01-01`
      ) || (a.rank || 999) - (b.rank || 999)
  );

  const affiliations = [...affMap.values()]
    .map((x) => ({ ...x, years: [...x.years].sort((a, b) => a - b) }))
    .sort((a, b) => (b.years[b.years.length - 1] ?? 0) - (a.years[a.years.length - 1] ?? 0));

  const disciplineProgressions: DisciplineProgression[] = [];
  for (const [family, entries] of progBuckets.entries()) {
    entries.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    const best = Math.max(...entries.map((e) => e.score));
    const latest = entries[entries.length - 1];
    const earliest = entries[0];
    const highestTierEntry = entries.reduce((acc, cur) =>
      cur.tierRank > acc.tierRank ? cur : acc
    );
    const routineChanged = earliest.routine !== latest.routine;
    // Only compute a numeric score delta across starts of the exact same routine
    const sameRoutineEntries = entries.filter((e) => e.routine === latest.routine);
    const sameRoutineDelta =
      sameRoutineEntries.length >= 2
        ? Number(
            (
              sameRoutineEntries[sameRoutineEntries.length - 1].score -
              sameRoutineEntries[0].score
            ).toFixed(3)
          )
        : null;

    disciplineProgressions.push({
      family,
      highestTier: highestTierEntry.tierLabel,
      bestScore: best.toFixed(3),
      latestScore: latest.score.toFixed(3),
      earliestScore: earliest.score.toFixed(3),
      earliestRoutine: earliest.routine,
      latestRoutine: latest.routine,
      routineChanged,
      delta: sameRoutineDelta,
      entriesCount: entries.length,
    });
  }
  disciplineProgressions.sort(
    (a, b) => Number(b.bestScore) - Number(a.bestScore)
  );

  return {
    handle: ath.handle,
    fullName: ath.full_name,
    chineseName: ath.chinese_name ?? "",
    schoolName: curClubObj?.name ?? affiliations[0]?.name ?? "Independent",
    currentSchoolSlug: curClubObj?.slug ?? affiliations[0]?.slug ?? null,
    schoolType: formatOrgType(curClubObj?.org_type),
    cohortYear: ath.cohort_year ?? null,
    bio: ath.bio ?? null,
    isNationalSquad: ath.is_national_squad,
    claimed: Boolean(ath.claimed_by_user_id),
    primaryDisciplines: [...families],
    affiliations,
    disciplineProgressions,
    personalBests: [...pbMap.values()].sort(
      (a, b) => Number(b.score) - Number(a.score)
    ),
    history,
  };
}

export async function getFeaturedAthlete(): Promise<AthleteProfileDetail | null> {
  const featuredList = await getFeaturedAthletes(1);
  if (featuredList[0]) {
    const profile = await getAthleteProfile(featuredList[0].handle);
    if (profile) return profile;
  }
  if (!IS_DEMO_MODE) return null;
  const s = SAMPLE_ATHLETES[0];
  return {
    ...s,
    cohortYear: Number(s.cohort) || null,
    bio: null,
    currentSchoolSlug: null,
    affiliations: [],
    disciplineProgressions: [],
  };
}

export async function getClubsDirectory(
  query = "",
  orgType = ""
): Promise<ClubDirectoryItem[]> {
  const sb = getPublicClient();
  if (!sb) return [];

  let req = sb
    .from("schools_clubs")
    .select("slug, name, chinese_name, org_type, region")
    .order("name", { ascending: true })
    .limit(350);

  const sanitized = sanitizePostgrestPattern(query);
  if (sanitized) {
    req = req.or(`name.ilike.%${sanitized}%,chinese_name.ilike.%${sanitized}%`);
  }
  if (orgType && orgType !== "all") {
    if (orgType === "academy_club") {
      req = req.in("org_type", ["private_academy", "community_club"]);
    } else {
      req = req.eq("org_type", orgType);
    }
  }

  const { data } = await req;
  return (data || []).map((c) => ({
    slug: c.slug,
    name: c.name,
    chineseName: c.chinese_name ?? null,
    orgType: formatOrgType(c.org_type),
    orgTypeRaw: c.org_type,
    region: c.region ?? null,
  }));
}

export async function getClubProfile(
  slug: string,
  filters?: { year?: number | null; competitionSlug?: string | null }
): Promise<ClubProfileDetail | null> {
  const sb = getPublicClient();
  if (!sb) return null;

  const { data: club } = await sb
    .from("schools_clubs")
    .select(
      "id, slug, name, short_name, chinese_name, org_type, region, website_url"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!club) return null;

  const [resQuery, coachQuery, tallyQuery] = await Promise.all([
    sb
      .from("results")
      .select(
        "id, rank, medal, final_score, athletes(handle, full_name, chinese_name, cohort_year), events(slug, name, division, disciplines(category), competitions(slug, name, year))"
      )
      .eq("school_club_id", club.id)
      .limit(2500),
    sb
      .from("coach_squad_members")
      .select("coach_user_id, profiles(id, display_name)")
      .eq("school_club_id", club.id),
    sb
      .from("v_club_medal_tally")
      .select("gold, silver, bronze")
      .eq("club_id", club.id)
      .maybeSingle(),
  ]);

  const filterYear = filters?.year ?? null;
  const filterComp = filters?.competitionSlug?.trim() || null;
  const hasFilter = Boolean(filterYear || filterComp);

  const medals = hasFilter
    ? { gold: 0, silver: 0, bronze: 0 }
    : {
        gold: Number(tallyQuery.data?.gold ?? 0),
        silver: Number(tallyQuery.data?.silver ?? 0),
        bronze: Number(tallyQuery.data?.bronze ?? 0),
      };
  const yearsSet = new Set<number>();
  const compsMap = new Map<string, { slug: string; name: string; year: number }>();
  const rosterMap = new Map<string, ClubRosterAthlete>();
  const groupResults: ClubGroupResult[] = [];

  for (const r of resQuery.data || []) {
    const ath = (Array.isArray(r.athletes) ? r.athletes[0] : r.athletes) as {
      handle?: string;
      full_name?: string;
      chinese_name?: string | null;
      cohort_year?: number | null;
    } | null;
    const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
      slug?: string;
      name?: string;
      division?: string;
      disciplines?: { category?: string } | Array<{ category?: string }>;
      competitions?:
        | { slug?: string; name?: string; year?: number }
        | Array<{ slug?: string; name?: string; year?: number }>;
    } | null;
    const disc = ev
      ? Array.isArray(ev.disciplines)
        ? ev.disciplines[0]
        : ev.disciplines
      : null;
    const comp = ev
      ? Array.isArray(ev.competitions)
        ? ev.competitions[0]
        : ev.competitions
      : null;
    const year = comp?.year ?? 2026;
    yearsSet.add(year);
    if (comp?.slug && comp?.name && !compsMap.has(comp.slug)) {
      compsMap.set(comp.slug, { slug: comp.slug, name: comp.name, year });
    }

    // Apply active filter (competition takes precedence if both specified)
    if (filterComp && comp?.slug !== filterComp) continue;
    if (!filterComp && filterYear && year !== filterYear) continue;

    if (hasFilter) {
      if (r.medal === "gold") medals.gold++;
      else if (r.medal === "silver") medals.silver++;
      else if (r.medal === "bronze") medals.bronze++;
    }

    const isGroupEvent =
      disc?.category === "group" ||
      (ath?.full_name ? isTeamPlaceholderName(ath.full_name, club.name) : false);

    if (isGroupEvent) {
      if (ev?.slug && ev?.name && comp?.slug) {
        groupResults.push({
          id: r.id,
          year,
          competitionSlug: comp.slug,
          competitionName: comp.name ?? "Competition",
          eventSlug: ev.slug,
          eventName: ev.name,
          division: ev.division ?? "",
          rank: r.rank ?? null,
          medal:
            r.medal === "gold" || r.medal === "silver" || r.medal === "bronze"
              ? r.medal
              : undefined,
          finalScore: r.final_score ? Number(r.final_score).toFixed(3) : null,
        });
      }
      continue;
    }

    if (!ath?.handle || !ath.full_name) continue;

    const cur: ClubRosterAthlete = rosterMap.get(ath.handle) ?? {
      handle: ath.handle,
      fullName: ath.full_name,
      chineseName: ath.chinese_name ?? null,
      cohortYear: ath.cohort_year ?? null,
      years: [],
      eventCount: 0,
      gold: 0,
      silver: 0,
      bronze: 0,
      bestScore: null,
    };

    if (!cur.years.includes(year)) cur.years.push(year);
    cur.eventCount++;
    if (r.medal === "gold") cur.gold++;
    else if (r.medal === "silver") cur.silver++;
    else if (r.medal === "bronze") cur.bronze++;

    if (r.final_score) {
      const s = Number(r.final_score);
      if (!cur.bestScore || s > Number(cur.bestScore)) {
        cur.bestScore = s.toFixed(3);
      }
    }
    rosterMap.set(ath.handle, cur);
  }

  groupResults.sort(
    (a, b) => b.year - a.year || (a.rank ?? 999) - (b.rank ?? 999)
  );

  const coachMap = new Map<
    string,
    { id: string; displayName: string; athleteCount: number }
  >();
  for (const c of coachQuery.data || []) {
    const prof = (Array.isArray(c.profiles) ? c.profiles[0] : c.profiles) as {
      id?: string;
      display_name?: string;
    } | null;
    if (!prof?.id) continue;
    const existing = coachMap.get(prof.id) ?? {
      id: prof.id,
      displayName: prof.display_name || "Coach",
      athleteCount: 0,
    };
    existing.athleteCount++;
    coachMap.set(prof.id, existing);
  }

  const athletes = [...rosterMap.values()]
    .map((a) => ({ ...a, years: [...a.years].sort((x, y) => x - y) }))
    .sort(
      (a, b) =>
        (b.years[b.years.length - 1] ?? 0) - (a.years[a.years.length - 1] ?? 0) ||
        b.gold - a.gold ||
        a.fullName.localeCompare(b.fullName)
    );

  const competitions = [...compsMap.values()].sort(
    (a, b) => b.year - a.year || a.name.localeCompare(b.name)
  );

  return {
    slug: club.slug,
    name: club.name,
    shortName: club.short_name ?? null,
    chineseName: club.chinese_name ?? null,
    orgType: formatOrgType(club.org_type),
    orgTypeRaw: club.org_type,
    region: club.region ?? null,
    websiteUrl: club.website_url ?? null,
    medals,
    coaches: [...coachMap.values()],
    yearsActive: [...yearsSet].sort((a, b) => b - a),
    competitions,
    groupResults,
    athletes,
  };
}

export interface OrgStandingRow {
  slug: string;
  name: string;
  orgTypeRaw: string;
  orgType: string;
  entries: number;
  athleteCount: number;
  gold: number;
  silver: number;
  bronze: number;
  totalMedals: number;
}

export interface PublicPlatformStats {
  totals: {
    competitions: number;
    events: number;
    results: number;
    athletes: number;
    clubs: number;
    disciplines: number;
  };
  years: number[];
  competitions: CompetitionSummary[];
  schools: OrgStandingRow[];
  clubs: OrgStandingRow[];
}

const SCHOOL_ORG_TYPES = new Set([
  "moe_primary",
  "moe_secondary",
  "moe_jc_ci",
  "tertiary",
]);

export async function getPublicPlatformStats(filters?: {
  year?: number | null;
  competitionSlug?: string | null;
}): Promise<PublicPlatformStats> {
  const sb = getPublicClient();
  if (!sb) {
    return {
      totals: {
        competitions: 0,
        events: 0,
        results: 0,
        athletes: 0,
        clubs: 0,
        disciplines: 0,
      },
      years: [],
      competitions: [],
      schools: [],
      clubs: [],
    };
  }

  const [
    compCount,
    eventCount,
    resultCount,
    athleteCount,
    clubCount,
    discCount,
    competitions,
    standingsRes,
  ] = await Promise.all([
    sb.from("competitions").select("id", { count: "exact", head: true }),
    sb.from("events").select("id", { count: "exact", head: true }),
    sb.from("results").select("id", { count: "exact", head: true }),
    sb.from("athletes").select("id", { count: "exact", head: true }),
    sb.from("schools_clubs").select("id", { count: "exact", head: true }),
    sb.from("disciplines").select("id", { count: "exact", head: true }),
    getCompetitions(),
    sb.rpc("get_public_org_standings", {
      p_year: filters?.year ?? null,
      p_competition_slug: filters?.competitionSlug ?? null,
    }),
  ]);

  const rows = (
    (standingsRes.data || []) as Array<{
      slug: string;
      name: string;
      org_type: string;
      entries: number;
      athlete_count: number;
      gold: number;
      silver: number;
      bronze: number;
      total_medals: number;
    }>
  ).map((r) => ({
    slug: r.slug,
    name: r.name,
    orgTypeRaw: r.org_type,
    orgType: formatOrgType(r.org_type),
    entries: Number(r.entries ?? 0),
    athleteCount: Number(r.athlete_count ?? 0),
    gold: Number(r.gold ?? 0),
    silver: Number(r.silver ?? 0),
    bronze: Number(r.bronze ?? 0),
    totalMedals: Number(r.total_medals ?? 0),
  }));

  const schools = rows.filter((r) => SCHOOL_ORG_TYPES.has(r.orgTypeRaw));
  const clubs = rows.filter((r) => !SCHOOL_ORG_TYPES.has(r.orgTypeRaw));
  const years = [...new Set(competitions.map((c) => c.year))].sort(
    (a, b) => b - a
  );

  return {
    totals: {
      competitions: compCount.count ?? 0,
      events: eventCount.count ?? 0,
      results: resultCount.count ?? 0,
      athletes: athleteCount.count ?? 0,
      clubs: clubCount.count ?? 0,
      disciplines: discCount.count ?? 0,
    },
    years,
    competitions,
    schools,
    clubs,
  };
}

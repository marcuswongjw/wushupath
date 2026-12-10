import Link from "next/link";
import { getPublicPlatformStats, type OrgStandingRow } from "@/lib/data";

export const metadata = {
  title: "Singapore Wushu Stats & Standings — WushuPath",
  description:
    "Complete Singapore Wushu medal tallies and participation stats across all MOE schools, Wushu academies & clubs, filterable by year or competition.",
};
export const revalidate = 60;

function buildStatsHref(params: {
  year?: number | null;
  competition?: string | null;
  level?: string | null;
  sort?: string | null;
}) {
  const qs = new URLSearchParams();
  if (params.competition) {
    qs.set("competition", params.competition);
  } else if (params.year) {
    qs.set("year", String(params.year));
  }
  if (params.level && params.level !== "all") qs.set("level", params.level);
  if (params.sort && params.sort !== "medals") qs.set("sort", params.sort);
  const str = qs.toString();
  return str ? `/stats?${str}` : "/stats";
}

function sortRows(rows: OrgStandingRow[], sort: "medals" | "entries") {
  return [...rows].sort((a, b) => {
    if (sort === "entries") {
      return (
        b.entries - a.entries ||
        b.gold - a.gold ||
        b.silver - a.silver ||
        a.name.localeCompare(b.name)
      );
    }
    return (
      b.gold - a.gold ||
      b.silver - a.silver ||
      b.bronze - a.bronze ||
      b.entries - a.entries ||
      a.name.localeCompare(b.name)
    );
  });
}

function OrgStandingsTable({
  rows,
  clubLinkQuery,
  emptyLabel,
}: {
  rows: OrgStandingRow[];
  clubLinkQuery: string;
  emptyLabel: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
            <th className="w-10 px-3 py-2.5 font-medium sm:w-12 sm:px-4">#</th>
            <th className="py-2.5 pr-2 font-medium">Organisation</th>
            <th className="hidden py-2.5 font-medium md:table-cell">Type</th>
            <th className="hidden py-2.5 text-right font-medium sm:table-cell">
              Athletes
            </th>
            <th className="py-2.5 text-right font-medium">Entries</th>
            <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium sm:px-4">
              Medals (G/S/B)
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
          {rows.map((r, idx) => (
            <tr key={r.slug} className="hover:bg-[var(--wp-color-canvas)]/50">
              <td className="px-3 py-2.5 text-xs font-semibold text-[var(--wp-color-slate)] sm:px-4">
                {idx + 1}
              </td>
              <td className="py-2.5 pr-2 font-semibold text-[var(--wp-color-ink)]">
                <Link
                  href={`/clubs/${r.slug}${clubLinkQuery}`}
                  className="hover:text-[var(--wp-color-vermilion)] hover:underline"
                >
                  {r.name}
                </Link>
              </td>
              <td className="hidden py-2.5 text-xs text-[var(--wp-color-slate)] md:table-cell">
                {r.orgType}
              </td>
              <td className="hidden py-2.5 text-right text-xs text-[var(--wp-color-slate)] sm:table-cell">
                {r.athleteCount.toLocaleString()}
              </td>
              <td className="py-2.5 text-right text-xs font-semibold text-[var(--wp-color-ink)]">
                {r.entries.toLocaleString()}
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 text-right text-xs sm:px-4">
                <span className="font-semibold text-[var(--wp-color-gold)]">
                  {r.gold}G
                </span>{" "}
                ·{" "}
                <span className="font-semibold text-slate-600">
                  {r.silver}S
                </span>{" "}
                ·{" "}
                <span className="font-semibold text-orange-800">
                  {r.bronze}B
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PublicStatsPage({
  searchParams,
}: {
  searchParams: Promise<{
    year?: string;
    competition?: string;
    level?: string;
    sort?: string;
  }>;
}) {
  const {
    year: yearParam,
    competition: compParam,
    level = "all",
    sort: sortParam = "medals",
  } = await searchParams;

  const activeCompetition = compParam?.trim() || null;
  const activeYear =
    !activeCompetition && yearParam && /^\d{4}$/.test(yearParam)
      ? Number(yearParam)
      : null;
  const activeSort: "medals" | "entries" =
    sortParam === "entries" ? "entries" : "medals";

  const { totals, years, competitions, schools, clubs } =
    await getPublicPlatformStats({
      year: activeYear,
      competitionSlug: activeCompetition,
    });

  const activeCompObj = activeCompetition
    ? competitions.find((c) => c.slug === activeCompetition) ?? null
    : null;

  const filteredSchools = sortRows(
    level && level !== "all"
      ? schools.filter((s) => s.orgTypeRaw === level)
      : schools,
    activeSort
  );
  const sortedClubs = sortRows(clubs, activeSort);

  // Preserve filter when clicking through to a school/club page
  const clubLinkQuery = activeCompetition
    ? `?competition=${encodeURIComponent(activeCompetition)}`
    : activeYear
      ? `?year=${activeYear}`
      : "";

  const scopeLabel = activeCompObj
    ? activeCompObj.name
    : activeYear
      ? `${activeYear} season`
      : "All-time";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Community Statistics · 数据总览
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Singapore Wushu Coverage &amp; Standings
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Complete medal tallies and participation counts across all MOE schools
        and Wushu academies &amp; clubs, filterable by year or individual
        competition.
      </p>

      {/* Public Totals */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Competitions", totals.competitions, "/competitions"],
          ["Events", totals.events, "/competitions"],
          ["Results", totals.results, "/competitions"],
          ["Athletes", totals.athletes, "/athletes"],
          ["Schools & Clubs", totals.clubs, "/clubs"],
          ["Disciplines", totals.disciplines, "/guide"],
        ].map(([label, val, href]) => (
          <Link
            key={String(label)}
            href={String(href)}
            className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
          >
            <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[var(--wp-color-ink)]">
              {Number(val).toLocaleString()}
            </dd>
          </Link>
        ))}
      </dl>

      {/* Unified Filter Bar (Year, Competition, Sort) */}
      <div className="mt-8 space-y-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--wp-color-ink)]">
            Filter Standings · Showing {scopeLabel}
          </p>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[var(--wp-color-slate)]">Sort by:</span>
            {(
              [
                ["medals", "Medals (G/S/B)"],
                ["entries", "Entries"],
              ] as const
            ).map(([k, lbl]) => (
              <Link
                key={k}
                href={buildStatsHref({
                  year: activeYear,
                  competition: activeCompetition,
                  level,
                  sort: k,
                })}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeSort === k
                    ? "bg-[var(--wp-color-jade)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                {lbl}
              </Link>
            ))}
          </div>
        </div>

        {/* Year pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
            Year:
          </span>
          <Link
            href={buildStatsHref({ level, sort: activeSort })}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              !activeYear && !activeCompetition
                ? "bg-[var(--wp-color-ink)] text-white"
                : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
            }`}
          >
            All time
          </Link>
          {years.map((yr) => (
            <Link
              key={yr}
              href={buildStatsHref({ year: yr, level, sort: activeSort })}
              className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums transition-colors ${
                activeYear === yr
                  ? "bg-[var(--wp-color-ink)] text-white"
                  : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
              }`}
            >
              {yr}
            </Link>
          ))}
        </div>

        {/* Competition pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
            Competition:
          </span>
          {competitions.map((comp) => (
            <Link
              key={comp.slug}
              href={buildStatsHref({
                competition: comp.slug,
                level,
                sort: activeSort,
              })}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                activeCompetition === comp.slug
                  ? "bg-[var(--wp-color-vermilion)] text-white"
                  : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
              }`}
            >
              {comp.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Section 1: All Wushu Academies & Clubs */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Wushu Academies &amp; Clubs ({sortedClubs.length})
            </h2>
            <p className="text-xs text-[var(--wp-color-slate)]">
              Private Wushu academies, martial arts associations, and community
              clubs · {scopeLabel}
            </p>
          </div>
          <Link
            href="/clubs?type=academy_club"
            className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
          >
            Browse directory →
          </Link>
        </div>

        <OrgStandingsTable
          rows={sortedClubs}
          clubLinkQuery={clubLinkQuery}
          emptyLabel="No Wushu academy or club results recorded for this filter."
        />
      </section>

      {/* Section 2: All Schools */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Schools ({filteredSchools.length})
            </h2>
            <p className="text-xs text-[var(--wp-color-slate)]">
              MOE Primary, Secondary, JC/CI, and Tertiary teams · {scopeLabel}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["all", "All schools"],
              ["moe_primary", "MOE Primary"],
              ["moe_secondary", "MOE Secondary"],
              ["moe_jc_ci", "MOE JC / CI"],
            ].map(([k, lbl]) => (
              <Link
                key={k}
                href={buildStatsHref({
                  year: activeYear,
                  competition: activeCompetition,
                  level: k,
                  sort: activeSort,
                })}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  level === k
                    ? "bg-[var(--wp-color-ink)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                {lbl}
              </Link>
            ))}
          </div>
        </div>

        <OrgStandingsTable
          rows={filteredSchools}
          clubLinkQuery={clubLinkQuery}
          emptyLabel="No school results recorded for this filter."
        />
      </section>

      {/* Section 3: Competition Coverage */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Imported Competitions ({competitions.length})
          </h2>
          <Link
            href="/competitions"
            className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
          >
            Browse all scorecards →
          </Link>
        </div>

        <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                <th className="px-4 py-2.5 font-medium">Competition</th>
                <th className="py-2.5 font-medium">Organiser</th>
                <th className="py-2.5 font-medium">Dates</th>
                <th className="py-2.5 text-right font-medium">Events</th>
                <th className="px-4 py-2.5 text-right font-medium">Entries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
              {competitions.map((c) => (
                <tr key={c.slug} className="hover:bg-[var(--wp-color-canvas)]/50">
                  <td className="px-4 py-3 font-semibold text-[var(--wp-color-ink)]">
                    <Link
                      href={`/competitions/${c.slug}`}
                      className="hover:text-[var(--wp-color-vermilion)] hover:underline"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="py-3 text-xs text-[var(--wp-color-slate)]">
                    {c.organiser}
                  </td>
                  <td className="py-3 text-xs text-[var(--wp-color-slate)]">
                    {c.dateRange}
                  </td>
                  <td className="py-3 text-right text-xs">
                    {c.eventCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-display font-bold text-[var(--wp-color-ink)]">
                    {c.totalEntries.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

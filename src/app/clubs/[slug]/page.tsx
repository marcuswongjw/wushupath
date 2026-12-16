import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatYearSpan, getClubProfile } from "@/lib/data";
import { RankBadge } from "@/components/ui";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const club = await getClubProfile(slug);
  if (!club) return { title: "School / Club not found — WushuPath" };
  return {
    title: `${club.name} Wushu Roster & Medals — WushuPath`,
    description: `${club.name} (${club.orgType}) Wushu athletes, group results, and medal tally (${club.medals.gold}G / ${club.medals.silver}S / ${club.medals.bronze}B).`,
  };
}

export default async function ClubProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ year?: string; competition?: string }>;
}) {
  const { slug } = await params;
  const { year: yearParam, competition: compParam } = await searchParams;
  const activeCompetition = compParam?.trim() || null;
  const activeYear =
    !activeCompetition && yearParam && /^\d{4}$/.test(yearParam)
      ? Number(yearParam)
      : null;

  const club = await getClubProfile(slug, {
    year: activeYear,
    competitionSlug: activeCompetition,
  });
  if (!club) notFound();

  const activeCompObj = activeCompetition
    ? club.competitions.find((c) => c.slug === activeCompetition) ?? null
    : null;

  const filteredAthletes = club.athletes;
  const filteredGroupResults = club.groupResults;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/clubs"
        className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
      >
        ← All schools &amp; clubs
      </Link>

      {/* Club Header */}
      <header className="mt-4 overflow-hidden rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--wp-color-canvas)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-slate)]">
                {club.orgType}
              </span>
              {club.region ? (
                <span className="text-xs text-[var(--wp-color-slate)]">
                  {club.region}
                </span>
              ) : null}
              {club.yearsActive.length > 0 ? (
                <span className="text-xs tabular-nums text-[var(--wp-color-slate)]">
                  Active {formatYearSpan(club.yearsActive)}
                </span>
              ) : null}
              {activeCompObj ? (
                <span className="rounded-full bg-[var(--wp-color-vermilion-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-vermilion-deep)]">
                  Filtered: {activeCompObj.name}
                </span>
              ) : activeYear ? (
                <span className="rounded-full bg-[var(--wp-color-vermilion-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-vermilion-deep)]">
                  Filtered: {activeYear}
                </span>
              ) : null}
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)] sm:text-3xl">
              {club.name}
            </h1>
            {club.chineseName ? (
              <p className="mt-0.5 text-base text-[var(--wp-color-slate)]">
                {club.chineseName}
              </p>
            ) : null}
            {club.websiteUrl ? (
              <a
                href={club.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-block text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
              >
                Official website ↗
              </a>
            ) : null}
          </div>

          {/* Medal pills */}
          <div className="flex shrink-0 gap-2.5 tabular-nums">
            <div className="rounded-xl bg-[var(--wp-color-gold-mist)] px-3.5 py-2 text-center ring-1 ring-[var(--wp-color-gold)]/25">
              <p className="font-display text-xl font-extrabold text-[var(--wp-color-gold)]">
                {club.medals.gold}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--wp-color-gold)]">
                Gold
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-center ring-1 ring-slate-300/70">
              <p className="font-display text-xl font-extrabold text-slate-700">
                {club.medals.silver}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Silver
              </p>
            </div>
            <div className="rounded-xl bg-orange-50 px-3.5 py-2 text-center ring-1 ring-orange-200">
              <p className="font-display text-xl font-extrabold text-orange-800">
                {club.medals.bronze}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                Bronze
              </p>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 divide-y divide-[var(--wp-color-veil)] border-t border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            ["Athletes recorded", String(club.athletes.length)],
            ["Group / team entries", String(club.groupResults.length)],
            ["Verified coaches", String(club.coaches.length)],
            [
              "Total medals",
              String(
                club.medals.gold + club.medals.silver + club.medals.bronze
              ),
            ],
          ].map(([label, value]) => (
            <div key={label} className="px-5 py-3">
              <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
              <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Filter by Year or Individual Competition */}
      {(club.yearsActive.length > 1 || club.competitions.length > 1) ? (
        <div className="mt-5 space-y-2.5 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]">
          {club.yearsActive.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
                Year:
              </span>
              <Link
                href={`/clubs/${club.slug}`}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !activeYear && !activeCompetition
                    ? "bg-[var(--wp-color-ink)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                All time
              </Link>
              {club.yearsActive.map((yr) => (
                <Link
                  key={yr}
                  href={`/clubs/${club.slug}?year=${yr}`}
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
          ) : null}

          {club.competitions.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
                Competition:
              </span>
              {club.competitions.map((comp) => (
                <Link
                  key={comp.slug}
                  href={`/clubs/${club.slug}?competition=${comp.slug}`}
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
          ) : null}
        </div>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Coaches sidebar */}
        <section>
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Coaches
          </h2>
          {club.coaches.length > 0 ? (
            <ul className="mt-3 space-y-2.5">
              {club.coaches.map((coach) => (
                <li
                  key={coach.id}
                  className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
                >
                  <p className="font-semibold text-[var(--wp-color-ink)]">
                    {coach.displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                    {coach.athleteCount} squad{" "}
                    {coach.athleteCount === 1 ? "athlete" : "athletes"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]">
              <p className="text-sm font-semibold text-[var(--wp-color-ink)]">
                No coaches listed yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--wp-color-slate)]">
                Coach this school CCA or club? Sign in to link your squad and
                appear here.
              </p>
              <Link
                href="/login"
                className="mt-3 inline-block rounded-lg bg-[var(--wp-color-ink)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
              >
                Coach sign in →
              </Link>
            </div>
          )}
        </section>

        {/* Main column: Group/Team Results + Individual Athletes */}
        <div className="min-w-0 space-y-8">
          {/* Group / Team Event Results */}
          {filteredGroupResults.length > 0 ? (
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
                    Group &amp; team results ({filteredGroupResults.length})
                  </h2>
                  <p className="text-xs text-[var(--wp-color-slate)]">
                    Group Quanshu, Group Weapon, and Jiti team finishes
                    representing {club.name}.
                  </p>
                </div>
              </div>
              <ol className="mt-3 overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
                {filteredGroupResults.map((g) => (
                  <li
                    key={g.id}
                    className="border-b border-[var(--wp-color-veil)] last:border-b-0"
                  >
                    <Link
                      href={`/competitions/${g.competitionSlug}?event=${g.eventSlug}`}
                      className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--wp-color-canvas)]/70"
                    >
                      {g.rank ? (
                        <RankBadge rank={g.rank} medal={g.medal} />
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center text-xs text-[var(--wp-color-slate)]">
                          —
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--wp-color-ink)]">
                          {g.eventName}
                        </p>
                        <p className="truncate text-xs text-[var(--wp-color-slate)]">
                          {g.competitionName} · {g.year}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-lg font-bold tabular-nums text-[var(--wp-color-ink)]">
                          {g.finalScore ?? "—"}
                        </p>
                        <p className="text-[11px] font-medium text-[var(--wp-color-jade)]">
                          Scorecard →
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {/* Athletes roster with years represented */}
          <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
                Athletes ({filteredAthletes.length})
              </h2>
              <p className="text-xs text-[var(--wp-color-slate)]">
                Showing each athlete and the year(s) they represented{" "}
                {club.name}.
              </p>
            </div>
          </div>

          {filteredAthletes.length === 0 ? (
            <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
              No individual athlete entries recorded for this selection.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--wp-color-canvas)] text-left text-xs text-[var(--wp-color-slate)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Athlete</th>
                    <th className="hidden py-2.5 font-medium sm:table-cell">
                      Year(s)
                    </th>
                    <th className="hidden py-2.5 text-right font-medium sm:table-cell">
                      Events
                    </th>
                    <th className="py-2.5 text-right font-medium">Medals</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Best
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {filteredAthletes.map((a) => (
                    <tr
                      key={a.handle}
                      className="border-t border-[var(--wp-color-veil)] hover:bg-[var(--wp-color-canvas)]/60"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/athletes/${a.handle}`}
                          className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                        >
                          {a.fullName}
                        </Link>
                        {a.chineseName ? (
                          <span className="ml-1.5 text-xs text-[var(--wp-color-slate)]">
                            {a.chineseName}
                          </span>
                        ) : null}
                        {a.cohortYear ? (
                          <span className="ml-2 text-xs text-[var(--wp-color-slate)]">
                            (b. {a.cohortYear})
                          </span>
                        ) : null}
                        <span className="mt-0.5 block text-[11px] text-[var(--wp-color-slate)] sm:hidden">
                          {formatYearSpan(a.years)} · {a.eventCount} events
                        </span>
                      </td>
                      <td className="hidden py-3 sm:table-cell">
                        <span className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--wp-color-ink)]">
                          {formatYearSpan(a.years)}
                        </span>
                      </td>
                      <td className="hidden py-3 text-right text-[var(--wp-color-slate)] sm:table-cell">
                        {a.eventCount}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <div className="inline-flex items-center gap-1 text-xs">
                          {a.gold > 0 ? (
                            <span className="rounded-full bg-[var(--wp-color-gold-mist)] px-1.5 py-0.5 font-semibold text-[var(--wp-color-gold)]">
                              {a.gold}G
                            </span>
                          ) : null}
                          {a.silver > 0 ? (
                            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                              {a.silver}S
                            </span>
                          ) : null}
                          {a.bronze > 0 ? (
                            <span className="rounded-full bg-orange-50 px-1.5 py-0.5 font-semibold text-orange-800">
                              {a.bronze}B
                            </span>
                          ) : null}
                          {a.gold + a.silver + a.bronze === 0 ? (
                            <span className="text-[var(--wp-color-grey)]">—</span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-display font-bold text-[var(--wp-color-ink)]">
                        {a.bestScore ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}

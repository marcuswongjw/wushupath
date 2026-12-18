import Link from "next/link";
import {
  getCompetitions,
  getFeaturedAthlete,
  getFeaturedAthletes,
  getSiteStats,
  getTopClubStandings,
} from "@/lib/data";
import { SourceBadge } from "@/components/ui";
import { getHomepageSpotlight } from "@/lib/rankings";

export const revalidate = 60;

export default async function HomePage() {
  const [stats, competitions, featured, spotlights, standingsData, rankingSpotlight] =
    await Promise.all([
      getSiteStats(),
      getCompetitions(),
      getFeaturedAthlete(),
      getFeaturedAthletes(3),
      getTopClubStandings(),
      getHomepageSpotlight(),
    ]);

  const recent = competitions.slice(0, 3);
  const initials = featured
    ? featured.fullName
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
    : "WP";

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr] md:py-20">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-[var(--wp-color-ink)] sm:text-5xl">
              A clearer view of your Wushu journey in Singapore.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--wp-color-slate)]">
              NSG, Pesta Sukan and National Championship results, club &amp;
              school standings, and every athlete&apos;s progression from
              Primary to Open — in one place.
            </p>

            <form action="/athletes" className="mt-7 flex max-w-lg gap-2">
              <label htmlFor="q" className="sr-only">
                Find an athlete or school
              </label>
              <input
                id="q"
                name="q"
                placeholder="Find an athlete or school…"
                className="h-11 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-4 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
              />
              <button className="h-11 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)]">
                Search
              </button>
            </form>
            <p className="mt-2 text-xs text-[var(--wp-color-slate)]">
              Browse results and public profiles for free. No account needed.
            </p>

            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[var(--wp-color-veil)] pt-6">
              {[
                [stats.competitions.toLocaleString(), "competitions"],
                [stats.athletes.toLocaleString(), "athletes"],
                [stats.results.toLocaleString(), "results"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-2xl font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                    {n}
                  </dd>
                  <dd className="text-xs text-[var(--wp-color-slate)]">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Featured profile card */}
          {featured ? (
            <Link
              href={`/athletes/${featured.handle}`}
              className="group self-center rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] p-6 shadow-[var(--wp-shadow-md)] transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--wp-color-ink)] font-display text-sm font-bold text-white">
                  {initials}
                </div>
                <div>
                  <p className="font-semibold text-[var(--wp-color-ink)]">
                    {featured.fullName}{" "}
                    {featured.chineseName ? (
                      <span className="font-normal text-[var(--wp-color-slate)]">
                        {featured.chineseName}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[var(--wp-color-slate)]">
                    {featured.schoolName}
                  </p>
                </div>
              </div>
              <div className="mt-5 space-y-2.5">
                {featured.personalBests.slice(0, 3).map((pb) => (
                  <div
                    key={pb.discipline}
                    className="flex items-center justify-between rounded-lg bg-[var(--wp-color-card)] px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--wp-color-ink)]">
                        {pb.discipline}
                      </p>
                      <p className="text-xs text-[var(--wp-color-slate)]">
                        {pb.chineseName ? `${pb.chineseName} · ` : ""}
                        {pb.competition}
                      </p>
                    </div>
                    <span className="font-display text-lg font-bold tabular-nums text-[var(--wp-color-vermilion)]">
                      {pb.score}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs font-semibold text-[var(--wp-color-jade)] group-hover:underline">
                Explore athlete profile →
              </p>
            </Link>
          ) : (
            <div className="self-center rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] p-6 text-sm text-[var(--wp-color-slate)]">
              Featured athlete profile is currently unavailable.{" "}
              <Link
                href="/athletes"
                className="font-semibold text-[var(--wp-color-jade)] underline"
              >
                Browse athlete directory →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Recent scorecards */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--wp-color-ink)]">
              Recent competition results
            </h2>
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              Published scorecards. Source status is shown on each card.
            </p>
          </div>
          <Link
            href="/competitions"
            className="text-sm font-semibold text-[var(--wp-color-jade)] hover:underline"
          >
            All results
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {recent.map((c) => (
            <Link
              key={c.slug}
              href={`/competitions/${c.slug}`}
              className="flex flex-col rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)] transition-shadow hover:shadow-[var(--wp-shadow-md)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--wp-color-slate)]">
                  {c.dateRange}
                </span>
                <SourceBadge status={c.status} />
              </div>
              <h3 className="mt-3 font-semibold leading-snug text-[var(--wp-color-ink)]">
                {c.name}
              </h3>
              {c.chineseName ? (
                <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                  {c.chineseName}
                </p>
              ) : null}
              <p className="mt-3 text-xs text-[var(--wp-color-slate)]">
                {c.organiser}
                {c.venue ? ` · ${c.venue}` : ""}
              </p>
              <div className="mt-auto flex items-center justify-between pt-4 text-xs">
                <span className="tabular-nums text-[var(--wp-color-slate)]">
                  {c.totalEntries.toLocaleString()} entries · {c.eventCount}{" "}
                  events
                </span>
                <span className="font-semibold text-[var(--wp-color-vermilion)]">
                  Open scorecard
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Athlete spotlights */}
      {spotlights.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--wp-color-ink)]">
                Athlete spotlights
              </h2>
              <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
                Explore multi-event athlete records, personal bests, and score
                timelines.
              </p>
            </div>
            <Link
              href="/athletes"
              className="text-sm font-semibold text-[var(--wp-color-jade)] hover:underline"
            >
              Browse all athletes
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {spotlights.map((a) => {
              const ini = a.fullName
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? "")
                .join("");
              return (
                <Link
                  key={a.handle}
                  href={`/athletes/${a.handle}`}
                  className="group flex items-center gap-3.5 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-vermilion)]/40 hover:shadow-[var(--wp-shadow-md)]"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--wp-color-ink)] font-display text-xs font-bold text-white">
                    {ini}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                      {a.fullName}
                    </p>
                    <p className="truncate text-xs text-[var(--wp-color-slate)]">
                      {a.schoolName}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-xs tabular-nums">
                      {(a.goldCount ?? 0) > 0 ? (
                        <span className="rounded-full bg-[var(--wp-color-gold-mist)] px-2 py-0.5 font-semibold text-[var(--wp-color-gold)]">
                          {a.goldCount}G
                        </span>
                      ) : null}
                      {a.bestScore ? (
                        <span className="font-semibold text-[var(--wp-color-jade)]">
                          PB {a.bestScore}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Top Performers & Rising Stars teaser */}
      {rankingSpotlight.topLeaders.length > 0 ||
      rankingSpotlight.topClimbers.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--wp-color-ink)]">
                {rankingSpotlight.latestYear} Top Performers &amp; Rising Stars
              </h2>
              <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
                Objective season medal leaders and fastest multi-year score climbers (2023–2026).
              </p>
            </div>
            <Link
              href="/rankings"
              className="text-sm font-semibold text-[var(--wp-color-jade)] hover:underline"
            >
              View full rankings →
            </Link>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--wp-color-ink)]">
                  {rankingSpotlight.latestYear} Medal Leaders
                </h3>
                <Link
                  href="/rankings"
                  className="text-xs font-semibold text-[var(--wp-color-vermilion)] hover:underline"
                >
                  Filter by track →
                </Link>
              </div>
              <ol className="mt-3 divide-y divide-[var(--wp-color-veil)]">
                {rankingSpotlight.topLeaders.map((l, idx) => (
                  <li key={l.handle} className="py-2.5 first:pt-1 last:pb-0">
                    <Link
                      href={`/athletes/${l.handle}`}
                      className="flex items-center justify-between gap-3 group"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-5 text-xs font-bold tabular-nums text-[var(--wp-color-slate)]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                            {l.fullName}
                          </p>
                          <p className="truncate text-xs text-[var(--wp-color-slate)]">
                            {l.schoolName}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
                        <span className="rounded-md bg-[var(--wp-color-gold-mist)] px-2 py-0.5 font-bold text-[var(--wp-color-gold)]">
                          {l.gold}G
                        </span>
                        {l.silver > 0 ? (
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                            {l.silver}S
                          </span>
                        ) : null}
                        {l.bronze > 0 ? (
                          <span className="rounded-md bg-orange-50 px-1.5 py-0.5 font-semibold text-orange-800">
                            {l.bronze}B
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--wp-color-ink)]">
                  Rising Stars · Fastest Climbers
                </h3>
                <Link
                  href="/rankings"
                  className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
                >
                  See all rising stars →
                </Link>
              </div>
              <ol className="mt-3 divide-y divide-[var(--wp-color-veil)]">
                {rankingSpotlight.topClimbers.map((c) => (
                  <li
                    key={`${c.handle}-${c.disciplineName}`}
                    className="py-2.5 first:pt-1 last:pb-0"
                  >
                    <Link
                      href={`/athletes/${c.handle}`}
                      className="flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                          {c.fullName}
                        </p>
                        <p className="truncate text-xs text-[var(--wp-color-slate)]">
                          {c.disciplineName} · {c.competitionSeries} ({c.fromYear}→{c.toYear})
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <span className="rounded-full bg-[var(--wp-color-jade-mist)] px-2 py-0.5 text-xs font-extrabold text-[var(--wp-color-jade-deep)]">
                          +{c.gain.toFixed(2)}
                        </span>
                        <p className="mt-0.5 text-[11px] text-[var(--wp-color-slate)]">
                          {c.fromScore.toFixed(2)} → {c.toScore.toFixed(2)}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      {/* School/Club standings + roles */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-4 sm:px-6 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            {standingsData.title}
          </h2>
          <p className="text-xs text-[var(--wp-color-slate)]">
            Calculated live from published results
          </p>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--wp-color-slate)]">
                <th className="pb-2 font-medium">Club / School</th>
                <th className="pb-2 text-right font-medium">G</th>
                <th className="pb-2 text-right font-medium">S</th>
                <th className="pb-2 text-right font-medium">B</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {standingsData.standings.map((s) => (
                <tr
                  key={s.school}
                  className="border-t border-[var(--wp-color-veil)]"
                >
                  <td className="py-2 font-medium text-[var(--wp-color-ink)]">
                    {s.slug ? (
                      <Link
                        href={`/clubs/${s.slug}`}
                        className="hover:text-[var(--wp-color-vermilion)] hover:underline"
                      >
                        {s.school}
                      </Link>
                    ) : (
                      s.school
                    )}
                  </td>
                  <td className="py-2 text-right font-semibold text-[var(--wp-color-gold)]">
                    {s.gold}
                  </td>
                  <td className="py-2 text-right">{s.silver}</td>
                  <td className="py-2 text-right">{s.bronze}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              t: "For athletes",
              s: "Public profile · optional claim",
              d: "Bring every NSG, Pesta Sukan and Nationals result, PB and routine together. Log Nandu progress privately.",
              cta: "Find your profile",
              href: "/athletes",
            },
            {
              t: "For parents",
              s: "Private workspace",
              d: "My Children overview, age-group eligibility, routine & Nandu logbooks, and shared coach notes in one view.",
              cta: "Open parent workspace",
              href: "/parent",
            },
            {
              t: "For coaches",
              s: "Private workspace",
              d: "School CCA or academy squad roster, live podium score benchmarks, and private or family-shared debrief notes.",
              cta: "Open coach workspace",
              href: "/coach",
            },
          ].map((r) => (
            <Link
              key={r.t}
              href={r.href}
              className="flex flex-col rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 hover:border-[var(--wp-color-jade)]/40"
            >
              <p className="text-xs font-semibold text-[var(--wp-color-jade)]">
                {r.s}
              </p>
              <h3 className="mt-1 font-bold text-[var(--wp-color-ink)]">
                {r.t}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
                {r.d}
              </p>
              <span className="mt-auto pt-4 text-sm font-semibold text-[var(--wp-color-vermilion)]">
                {r.cta} →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

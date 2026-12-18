import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatYearSpan, getAthleteProfile } from "@/lib/data";
import { RankBadge } from "@/components/ui";
import { CopyProfileLink } from "@/components/CopyProfileLink";
import { ClaimProfileCard } from "@/components/ClaimProfileCard";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const a = await getAthleteProfile(handle);
  if (!a) return { title: "Athlete not found — WushuPath" };
  const pb = a.personalBests[0]
    ? ` PB ${a.personalBests[0].score} (${a.personalBests[0].discipline}).`
    : "";
  return {
    title: `${a.fullName}${a.chineseName ? ` (${a.chineseName})` : ""} — WushuPath`,
    description: `${a.fullName} (${a.schoolName}) Singapore Wushu competition results, personal bests, and progression.${pb}`,
  };
}

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const a = await getAthleteProfile(handle);
  if (!a) notFound();

  const initials = a.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const medals = a.history.reduce(
    (acc, h) => (h.medal ? { ...acc, [h.medal]: acc[h.medal] + 1 } : acc),
    { gold: 0, silver: 0, bronze: 0 }
  );
  const totalPodiums = medals.gold + medals.silver + medals.bronze;
  const competitionsCount = new Set(a.history.map((h) => h.competitionSlug))
    .size;
  const bestOverall = a.personalBests[0]?.score ?? "—";

  const years = [...new Set(a.history.map((h) => h.year))].sort(
    (x, y) => y - x
  );

  // Progression chart for scored entries (oldest -> newest)
  const series = [...a.history]
    .reverse()
    .filter((h) => !Number.isNaN(parseFloat(h.finalScore)));
  const scores = series.map((h) => parseFloat(h.finalScore));
  const rawMin = scores.length ? Math.min(...scores) : 7.5;
  const rawMax = scores.length ? Math.max(...scores) : 9.5;
  const min = Math.floor((rawMin - 0.15) * 10) / 10;
  const max = Math.ceil((rawMax + 0.15) * 10) / 10;
  const W = 520,
    H = 148,
    PL = 34,
    PR = 18,
    PT = 22,
    PB = 24;
  const pts = scores.map((s, i) => {
    const x =
      series.length === 1
        ? (PL + W - PR) / 2
        : PL + (i * (W - PL - PR)) / (series.length - 1);
    const y = H - PB - ((s - min) / (max - min || 1)) * (H - PT - PB);
    return [x, y] as const;
  });
  const midScore = ((min + max) / 2).toFixed(1);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/athletes"
          className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
        >
          ← Athlete directory
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/athletes/${a.handle}/portfolio`}
            className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40 hover:text-[var(--wp-color-vermilion)]"
          >
            DSA Portfolio / PDF
          </Link>
          <CopyProfileLink />
        </div>
      </div>

      {/* Profile header */}
      <header className="mt-4 overflow-hidden rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--wp-color-ink)] font-display text-xl font-extrabold text-white ring-4 ring-[var(--wp-color-vermilion)]/15">
            {initials}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)] sm:text-3xl">
                {a.fullName}
              </h1>
              {a.chineseName ? (
                <span className="text-lg text-[var(--wp-color-slate)]">
                  {a.chineseName}
                </span>
              ) : null}
              {a.isNationalSquad ? (
                <span className="rounded-full bg-[var(--wp-color-vermilion-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-vermilion-deep)]">
                  National squad
                </span>
              ) : null}
              {a.claimed ? (
                <span className="rounded-full bg-[var(--wp-color-jade-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-jade-deep)]">
                  ✓ Verified profile
                </span>
              ) : null}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-[var(--wp-color-slate)]">
              {a.currentSchoolSlug ? (
                <Link
                  href={`/clubs/${a.currentSchoolSlug}`}
                  className="font-medium text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                >
                  {a.schoolName}
                </Link>
              ) : (
                <span className="font-medium text-[var(--wp-color-ink)]">
                  {a.schoolName}
                </span>
              )}
              <span className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--wp-color-slate)]">
                {a.schoolType}
              </span>
              {a.cohortYear ? (
                <span className="rounded-md border border-[var(--wp-color-veil)] bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--wp-color-ink)]">
                  Born {a.cohortYear}
                </span>
              ) : null}
            </div>

            {a.bio ? (
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--wp-color-slate)]">
                {a.bio}
              </p>
            ) : null}

            {/* Represented schools & clubs history */}
            {a.affiliations.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--wp-color-slate)]">
                  Represented:
                </span>
                {a.affiliations.map((aff) => {
                  const span = formatYearSpan(aff.years);
                  const chip = (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2.5 py-0.5 text-xs text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-ink)]/30">
                      <span className="font-medium">{aff.name}</span>
                      {span ? (
                        <span className="tabular-nums text-[var(--wp-color-slate)]">
                          · {span}
                        </span>
                      ) : null}
                    </span>
                  );
                  return aff.slug ? (
                    <Link key={aff.name} href={`/clubs/${aff.slug}`}>
                      {chip}
                    </Link>
                  ) : (
                    <span key={aff.name}>{chip}</span>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Medal pills */}
          <div className="flex shrink-0 gap-2.5 tabular-nums">
            <div className="rounded-xl bg-[var(--wp-color-gold-mist)] px-3.5 py-2 text-center ring-1 ring-[var(--wp-color-gold)]/25">
              <p className="font-display text-xl font-extrabold text-[var(--wp-color-gold)]">
                {medals.gold}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--wp-color-gold)]">
                Gold
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-center ring-1 ring-slate-300/70">
              <p className="font-display text-xl font-extrabold text-slate-700">
                {medals.silver}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Silver
              </p>
            </div>
            <div className="rounded-xl bg-orange-50 px-3.5 py-2 text-center ring-1 ring-orange-200">
              <p className="font-display text-xl font-extrabold text-orange-800">
                {medals.bronze}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                Bronze
              </p>
            </div>
          </div>
        </div>

        {/* Career snapshot strip */}
        <dl className="grid grid-cols-2 divide-y divide-[var(--wp-color-veil)] border-t border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            ["Competitions", String(competitionsCount)],
            ["Events entered", String(a.history.length)],
            ["Podium finishes", String(totalPodiums)],
            ["Personal best", bestOverall],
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

      {/* Interactive Claim & Edit Profile Card (supports self + multiple parents + coaches) */}
      <ClaimProfileCard
        handle={a.handle}
        athleteName={a.fullName}
        isAlreadyVerified={a.claimed}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.55fr]">
        {/* Left column: Discipline pathway, personal bests & progression */}
        <section className="min-w-0">
          {/* Discipline & Routine Pathway (Wushu-specific progression by weapon/fist family) */}
          {a.disciplineProgressions.length > 0 ? (
            <div className="mb-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
                  Discipline pathway
                </h2>
                <span className="text-xs text-[var(--wp-color-slate)]">
                  Tier &amp; score trend
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                {a.disciplineProgressions.map((dp) => (
                  <div
                    key={dp.family}
                    className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-3 shadow-[var(--wp-shadow-sm)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[var(--wp-color-ink)]">
                          {dp.family}
                        </span>
                        <span className="ml-2 rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--wp-color-slate)]">
                          {dp.highestTier}
                        </span>
                      </div>
                      <span className="font-display text-lg font-extrabold tabular-nums text-[var(--wp-color-vermilion)]">
                        {dp.bestScore}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[var(--wp-color-slate)]">
                      <span className="truncate">
                        {dp.routineChanged
                          ? `${dp.earliestRoutine} → ${dp.latestRoutine}`
                          : `Latest: ${dp.latestRoutine} (${dp.latestScore})`}
                      </span>
                      {dp.delta !== null ? (
                        <span
                          className={`shrink-0 font-semibold tabular-nums ${
                            dp.delta >= 0
                              ? "text-[var(--wp-color-jade)]"
                              : "text-[var(--wp-color-slate)]"
                          }`}
                        >
                          {dp.delta >= 0 ? "+" : ""}
                          {dp.delta.toFixed(3)} ({dp.entriesCount} runs)
                        </span>
                      ) : dp.routineChanged ? (
                        <span className="shrink-0 rounded bg-[var(--wp-color-canvas)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--wp-color-jade)]">
                          Routine step-up
                        </span>
                      ) : (
                        <span className="shrink-0">1 run</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Personal bests
            </h2>
            <span className="text-xs text-[var(--wp-color-slate)]">
              By routine
            </span>
          </div>

          {a.personalBests.length === 0 ? (
            <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 text-sm text-[var(--wp-color-slate)]">
              No scored routines recorded yet.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {a.personalBests.map((pb) => (
                <div
                  key={pb.discipline}
                  className="flex items-center justify-between rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-3 shadow-[var(--wp-shadow-sm)]"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-semibold text-[var(--wp-color-ink)]">
                      {pb.discipline}
                    </p>
                    <p className="truncate text-xs text-[var(--wp-color-slate)]">
                      {pb.chineseName ? `${pb.chineseName} · ` : ""}
                      {pb.competition}
                    </p>
                  </div>
                  <span className="font-display text-xl font-extrabold tabular-nums text-[var(--wp-color-vermilion)]">
                    {pb.score}
                  </span>
                </div>
              ))}
            </div>
          )}

          {pts.length > 0 ? (
            <>
              <div className="mt-6 flex items-baseline justify-between">
                <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
                  Score timeline
                </h2>
                <span className="text-xs text-[var(--wp-color-slate)]">
                  Oldest → newest
                </span>
              </div>
              <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="Final score progression across competitions"
                >
                  {[
                    [PT, max.toFixed(1)],
                    [(PT + H - PB) / 2, midScore],
                    [H - PB, min.toFixed(1)],
                  ].map(([gy, lbl]) => (
                    <g key={String(lbl)}>
                      <line
                        x1={PL}
                        y1={Number(gy)}
                        x2={W - PR}
                        y2={Number(gy)}
                        stroke="var(--wp-color-veil)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={PL - 6}
                        y={Number(gy) + 3}
                        textAnchor="end"
                        fontSize="10"
                        fill="var(--wp-color-slate)"
                        className="tabular-nums"
                      >
                        {lbl}
                      </text>
                    </g>
                  ))}

                  <polyline
                    points={pts.map((p) => p.join(",")).join(" ")}
                    fill="none"
                    stroke="var(--wp-color-jade)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {pts.map(([x, y], i) => (
                    <g key={i}>
                      <circle
                        cx={x}
                        cy={y}
                        r="4.5"
                        fill="var(--wp-color-card)"
                        stroke="var(--wp-color-vermilion)"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x}
                        y={y - 9}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fill="var(--wp-color-ink)"
                        className="tabular-nums"
                      >
                        {series[i].finalScore}
                      </text>
                      <text
                        x={x}
                        y={H - 6}
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="var(--wp-color-slate)"
                      >
                        {series[i].year}
                      </text>
                    </g>
                  ))}
                </svg>
                <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
                  Plotted across all scored events. Use Discipline Pathway above
                  to compare within the same weapon or barehand family.
                </p>
              </div>
            </>
          ) : null}
        </section>

        {/* Right column: Competition record grouped by year */}
        <section className="min-w-0">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Competition record
            </h2>
            <span className="text-xs text-[var(--wp-color-slate)]">
              Click any event to open scorecard
            </span>
          </div>

          <div className="mt-3 space-y-5">
            {years.map((yr) => {
              const items = a.history.filter((h) => h.year === yr);
              return (
                <div key={yr}>
                  <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-[var(--wp-color-slate)]">
                    {yr} Season · {items.length}{" "}
                    {items.length === 1 ? "event" : "events"}
                  </h3>
                  <ol className="overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
                    {items.map((h, i) => {
                      const href = h.eventSlug
                        ? `/competitions/${h.competitionSlug}?event=${h.eventSlug}`
                        : `/competitions/${h.competitionSlug}`;
                      return (
                        <li
                          key={i}
                          className="border-b border-[var(--wp-color-veil)] last:border-b-0"
                        >
                          <Link
                            href={href}
                            className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--wp-color-canvas)]/70"
                          >
                            {h.rank ? (
                              <RankBadge rank={h.rank} medal={h.medal} />
                            ) : (
                              <span className="inline-flex h-7 w-7 items-center justify-center text-xs text-[var(--wp-color-slate)]">
                                —
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-[var(--wp-color-ink)]">
                                {h.eventName}
                              </p>
                              <p className="truncate text-xs text-[var(--wp-color-slate)]">
                                {h.competitionName} · {h.division}
                                {h.schoolName ? ` · ${h.schoolName}` : ""}
                              </p>
                              {h.scoreA !== "—" ? (
                                <p className="mt-0.5 text-xs tabular-nums text-[var(--wp-color-slate)]">
                                  A {h.scoreA} · B {h.scoreB} · C {h.scoreC}
                                </p>
                              ) : null}
                              {h.topPercent !== undefined && h.fieldSize ? (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                                  <span
                                    className={
                                      h.topPercent <= 15
                                        ? "rounded-md bg-[var(--wp-color-jade-mist)] px-1.5 py-0.5 font-semibold text-[var(--wp-color-jade-deep)]"
                                        : "rounded-md bg-[var(--wp-color-canvas)] px-1.5 py-0.5 font-medium text-[var(--wp-color-slate)]"
                                    }
                                  >
                                    Top {h.topPercent}%
                                  </span>
                                  {h.fieldMedian ? (
                                    <span className="text-[var(--wp-color-slate)]">
                                      Field median {h.fieldMedian} · n={h.fieldSize}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                            <div className="text-right">
                              <p className="font-display text-lg font-bold tabular-nums text-[var(--wp-color-ink)]">
                                {h.finalScore}
                              </p>
                              <p className="text-[11px] font-medium text-[var(--wp-color-jade)]">
                                Scorecard →
                              </p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

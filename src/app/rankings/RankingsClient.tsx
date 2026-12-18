"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  RankingsDataset,
  RankingsGender,
  RankingsTrack,
} from "@/lib/rankings";

type TabMode = "leaders" | "rising";

const TRACK_OPTIONS: Array<{ id: RankingsTrack; label: string }> = [
  { id: "all", label: "All Tracks" },
  { id: "international", label: "International & Optional" },
  { id: "duan", label: "Formulated & Duan" },
  { id: "taiji", label: "Taiji" },
];

const GENDER_OPTIONS: Array<{ id: RankingsGender; label: string }> = [
  { id: "all", label: "All" },
  { id: "boys", label: "Boys / Male" },
  { id: "girls", label: "Girls / Female" },
];

function bucketLabel(b: string): string {
  if (b === "barehand") return "Barehand";
  if (b === "short_weapon") return "Short Weapon";
  if (b === "long_weapon") return "Long Weapon";
  return b;
}

function medalBadge(medal: string | null) {
  if (medal === "gold") {
    return (
      <span className="rounded-full bg-[var(--wp-color-gold-mist)] px-2 py-0.5 text-[11px] font-bold text-[var(--wp-color-gold)] ring-1 ring-[var(--wp-color-gold)]/25">
        Gold
      </span>
    );
  }
  if (medal === "silver") {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-300/70">
        Silver
      </span>
    );
  }
  if (medal === "bronze") {
    return (
      <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-800 ring-1 ring-orange-200">
        Bronze
      </span>
    );
  }
  return null;
}

export function RankingsClient({ dataset }: { dataset: RankingsDataset }) {
  const defaultYear = dataset.availableYears[0] ?? 2026;
  const [tab, setTab] = useState<TabMode>("leaders");
  const [year, setYear] = useState<number>(defaultYear);
  const [track, setTrack] = useState<RankingsTrack>("all");
  const [gender, setGender] = useState<RankingsGender>("all");
  const [showAllLeaders, setShowAllLeaders] = useState(false);

  const bucket = dataset.byYear[year];

  // Aggregate & filter Season Medal Leaders
  const filteredLeaders = useMemo(() => {
    const rows = bucket?.leaders ?? [];
    const byHandle = new Map<
      string,
      {
        handle: string;
        fullName: string;
        schoolName: string;
        schoolSlug: string | null;
        gold: number;
        silver: number;
        bronze: number;
        top8: number;
        eventsCount: number;
        bestScore: number;
        routines: Set<string>;
      }
    >();

    for (const r of rows) {
      if (track !== "all" && r.track !== track) continue;
      if (gender !== "all" && r.gender !== gender) continue;
      const cur = byHandle.get(r.handle);
      if (!cur) {
        byHandle.set(r.handle, {
          handle: r.handle,
          fullName: r.fullName,
          schoolName: r.schoolName,
          schoolSlug: r.schoolSlug,
          gold: r.gold,
          silver: r.silver,
          bronze: r.bronze,
          top8: r.top8,
          eventsCount: r.eventsCount,
          bestScore: r.bestScore,
          routines: new Set(r.routines),
        });
      } else {
        cur.gold += r.gold;
        cur.silver += r.silver;
        cur.bronze += r.bronze;
        cur.top8 += r.top8;
        cur.eventsCount += r.eventsCount;
        cur.bestScore = Math.max(cur.bestScore, r.bestScore);
        for (const rt of r.routines) cur.routines.add(rt);
      }
    }

    return [...byHandle.values()]
      .sort(
        (a, b) =>
          b.gold - a.gold ||
          b.silver - a.silver ||
          b.bronze - a.bronze ||
          b.top8 - a.top8 ||
          b.bestScore - a.bestScore
      )
      .map((item) => ({
        ...item,
        routines: [...item.routines].slice(0, 3),
      }));
  }, [bucket, track, gender]);

  const visibleLeaders = showAllLeaders
    ? filteredLeaders.slice(0, 60)
    : filteredLeaders.slice(0, 20);

  const filteredAllAround = useMemo(() => {
    const rows = bucket?.allAround ?? [];
    return rows
      .filter((r) => gender === "all" || r.gender === gender)
      .slice(0, 12);
  }, [bucket, gender]);

  const filteredRoutineHighs = useMemo(() => {
    const rows = bucket?.routineHighs ?? [];
    const seen = new Map<string, (typeof rows)[number]>();
    for (const r of rows) {
      if (track !== "all" && r.track !== track) continue;
      if (gender !== "all" && r.gender !== gender) continue;
      // When gender === "all", keep the single highest score per disciplineName
      const key = gender === "all" ? r.disciplineName : `${r.disciplineName}:${r.gender}`;
      const prev = seen.get(key);
      if (!prev || r.bestScore > prev.bestScore) {
        seen.set(key, r);
      }
    }
    return [...seen.values()]
      .sort((a, b) => b.bestScore - a.bestScore || b.fieldEntries - a.fieldEntries)
      .slice(0, 12);
  }, [bucket, track, gender]);

  return (
    <div className="mt-6 space-y-8">
      {/* Primary View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wp-color-veil)] pb-4">
        <div
          role="tablist"
          aria-label="Rankings sections"
          className="inline-flex rounded-xl border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "leaders"}
            onClick={() => setTab("leaders")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === "leaders"
                ? "bg-[var(--wp-color-ink)] text-white shadow-xs"
                : "text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
            }`}
          >
            Top Performers &amp; Season Leaders
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "rising"}
            onClick={() => setTab("rising")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === "rising"
                ? "bg-[var(--wp-color-vermilion)] text-white shadow-xs"
                : "text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
            }`}
          >
            Rising Stars · Emerging Talent
          </button>
        </div>

        <p className="text-xs text-[var(--wp-color-slate)]">
          Individual Taolu events · 2023–2026 verified results
        </p>
      </div>

      {tab === "leaders" ? (
        <div className="space-y-10">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[var(--wp-color-slate)]">
                Season:
              </span>
              {dataset.availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setYear(yr);
                    setShowAllLeaders(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                    year === yr
                      ? "bg-[var(--wp-color-ink)] text-white"
                      : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-[var(--wp-color-veil)] hidden sm:block" />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[var(--wp-color-slate)]">
                Track:
              </span>
              {TRACK_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTrack(opt.id);
                    setShowAllLeaders(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    track === opt.id
                      ? "bg-[var(--wp-color-vermilion)] text-white"
                      : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-[var(--wp-color-veil)] hidden sm:block" />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[var(--wp-color-slate)]">
                Category:
              </span>
              {GENDER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGender(opt.id);
                    setShowAllLeaders(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    gender === opt.id
                      ? "bg-[var(--wp-color-jade)] text-white"
                      : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Season Medal Leaders Table */}
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[var(--wp-color-ink)]">
                  {year} Season Medal Leaders
                </h2>
                <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                  Ranked by Gold → Silver → Bronze → Top-8 finishes → Highest verified score.
                </p>
              </div>
              <span className="text-xs font-medium tabular-nums text-[var(--wp-color-slate)]">
                Showing {visibleLeaders.length} of {filteredLeaders.length} medalists
              </span>
            </div>

            {visibleLeaders.length === 0 ? (
              <div className="mt-4 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-8 text-center text-sm text-[var(--wp-color-slate)]">
                No individual medalists match this filter combination. Try switching to &ldquo;All Tracks&rdquo; or another season.
              </div>
            ) : (
              <div className="mt-3 overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-[11px] font-bold uppercase tracking-wider text-[var(--wp-color-slate)]">
                        <th className="px-4 py-3 w-12">#</th>
                        <th className="px-4 py-3">Athlete &amp; School / Club</th>
                        <th className="px-3 py-3 text-center">Gold</th>
                        <th className="px-3 py-3 text-center">Silver</th>
                        <th className="px-3 py-3 text-center">Bronze</th>
                        <th className="px-3 py-3 text-right">Best Score</th>
                        <th className="px-4 py-3 hidden md:table-cell">Key Routines</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--wp-color-veil)]">
                      {visibleLeaders.map((row, idx) => (
                        <tr
                          key={row.handle}
                          className="transition-colors hover:bg-[var(--wp-color-canvas)]/50"
                        >
                          <td className="px-4 py-3 font-display text-sm font-bold tabular-nums text-[var(--wp-color-slate)]">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              href={`/athletes/${row.handle}`}
                              className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                            >
                              {row.fullName}
                            </Link>
                            <div className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                              {row.schoolSlug ? (
                                <Link
                                  href={`/clubs/${row.schoolSlug}`}
                                  className="hover:underline"
                                >
                                  {row.schoolName}
                                </Link>
                              ) : (
                                row.schoolName
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center tabular-nums">
                            <span
                              className={
                                row.gold > 0
                                  ? "inline-flex min-w-[1.75rem] justify-center rounded-md bg-[var(--wp-color-gold-mist)] px-2 py-0.5 text-xs font-extrabold text-[var(--wp-color-gold)]"
                                  : "text-xs text-[var(--wp-color-slate)]/50"
                              }
                            >
                              {row.gold}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center tabular-nums">
                            <span
                              className={
                                row.silver > 0
                                  ? "inline-flex min-w-[1.75rem] justify-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700"
                                  : "text-xs text-[var(--wp-color-slate)]/50"
                              }
                            >
                              {row.silver}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center tabular-nums">
                            <span
                              className={
                                row.bronze > 0
                                  ? "inline-flex min-w-[1.75rem] justify-center rounded-md bg-orange-50 px-2 py-0.5 text-xs font-bold text-orange-800"
                                  : "text-xs text-[var(--wp-color-slate)]/50"
                              }
                            >
                              {row.bronze}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-display font-bold tabular-nums text-[var(--wp-color-ink)]">
                            {row.bestScore.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {row.routines.map((rt) => (
                                <span
                                  key={rt}
                                  className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-[11px] text-[var(--wp-color-slate)]"
                                >
                                  {rt}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredLeaders.length > 20 ? (
                  <div className="border-t border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/50 px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllLeaders((v) => !v)}
                      className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
                    >
                      {showAllLeaders
                        ? "Show top 20"
                        : `Show top ${Math.min(60, filteredLeaders.length)} medalists`}
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </section>

          {/* 2. All-Around Multi-Category Standouts */}
          {filteredAllAround.length > 0 ? (
            <section>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-[var(--wp-color-ink)]">
                    {year} All-Around Standouts
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                    Athletes who reached the podium across multiple weapon &amp; barehand categories (Barehand, Short Weapon, Long Weapon) in {year}.
                  </p>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAllAround.map((aa) => (
                  <Link
                    key={aa.handle}
                    href={`/athletes/${aa.handle}`}
                    className="group flex flex-col justify-between rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-vermilion)]/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                          {aa.fullName}
                        </h3>
                        <span className="shrink-0 rounded-full bg-[var(--wp-color-jade-mist)] px-2 py-0.5 text-[11px] font-bold text-[var(--wp-color-jade-deep)]">
                          {aa.categoriesCount}-Discipline
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--wp-color-slate)]">
                        {aa.schoolName}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {aa.buckets.map((b) => (
                          <span
                            key={b}
                            className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--wp-color-ink)]"
                          >
                            {bucketLabel(b)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--wp-color-veil)] pt-2.5 text-xs tabular-nums">
                      <span className="font-semibold text-[var(--wp-color-gold)]">
                        {aa.gold} Gold · {aa.podiums} Podiums
                      </span>
                      <span className="text-[var(--wp-color-slate)]">
                        Avg <strong className="text-[var(--wp-color-ink)]">{aa.avgScore.toFixed(2)}</strong>
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* 3. Highest Verified Scores by Routine */}
          {filteredRoutineHighs.length > 0 ? (
            <section>
              <div>
                <h2 className="text-xl font-bold text-[var(--wp-color-ink)]">
                  {year} Top Verified Scores by Routine
                </h2>
                <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                  Highest scored performance in major routines (at least 8 scored entries in {year}). Click any card to open the scorecard.
                </p>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRoutineHighs.map((rh) => (
                  <Link
                    key={`${rh.disciplineName}-${rh.gender}`}
                    href={`/competitions/${rh.competitionSlug}?event=${rh.eventSlug}`}
                    className="group rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-jade)]/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-[var(--wp-color-jade)]">
                        {rh.disciplineName}
                      </span>
                      <span className="font-display text-lg font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                        {rh.bestScore.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                      {rh.fullName}
                    </p>
                    <p className="truncate text-xs text-[var(--wp-color-slate)]">
                      {rh.schoolName}
                    </p>
                    <p className="mt-2 truncate text-[11px] text-[var(--wp-color-slate)]">
                      {rh.competitionName} · {rh.division} (n={rh.fieldEntries})
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        /* RISING STARS TAB */
        <div className="space-y-10">
          {/* 1. Fastest Score Climbers */}
          <section>
            <div>
              <h2 className="text-xl font-bold text-[var(--wp-color-ink)]">
                Fastest Score Climbers (Same Routine &amp; Competition · 2023–2026)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                Athletes with the largest verified year-on-year score improvement in the exact same routine within the same competition series (active in 2025/2026, latest score ≥ 8.20).
              </p>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dataset.fastestClimbers.map((c) => (
                <Link
                  key={`${c.handle}-${c.disciplineName}-${c.competitionSeries}`}
                  href={`/athletes/${c.handle}`}
                  className="group flex flex-col justify-between rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-jade)]/50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                        {c.fullName}
                      </h3>
                      <span className="shrink-0 rounded-full bg-[var(--wp-color-jade-mist)] px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-[var(--wp-color-jade-deep)]">
                        +{c.gain.toFixed(2)} pts
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--wp-color-slate)]">
                      {c.schoolName}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-[var(--wp-color-ink)]">
                      {c.disciplineName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--wp-color-slate)]">
                      {c.competitionSeries}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--wp-color-veil)] pt-2.5 text-xs tabular-nums">
                    <span className="text-[var(--wp-color-slate)]">
                      {c.fromYear}: <strong>{c.fromScore.toFixed(2)}</strong> → {c.toYear}:{" "}
                      <strong className="text-[var(--wp-color-ink)]">{c.toScore.toFixed(2)}</strong>
                    </span>
                    {medalBadge(c.latestMedal)}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* 2. Difficulty Step-Up Performers */}
          <section>
            <div>
              <h2 className="text-xl font-bold text-[var(--wp-color-ink)]">
                Difficulty Step-Up Performers
              </h2>
              <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                Emerging athletes who progressed up a routine difficulty tier (e.g., Duan / Formulated → 1st Int. → 2nd/3rd Int. / Optional) and medaled on the podium in 2025/2026.
              </p>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dataset.stepUpPerformers.map((s) => (
                <Link
                  key={`${s.handle}-${s.disciplineName}`}
                  href={`/athletes/${s.handle}`}
                  className="group flex flex-col justify-between rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-vermilion)]/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                        {s.fullName}
                      </h3>
                      {medalBadge(s.latestMedal)}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--wp-color-slate)]">
                      {s.schoolName}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-[var(--wp-color-slate)]">
                        {s.fromTier} ({s.fromYear})
                      </span>
                      <span className="font-bold text-[var(--wp-color-vermilion)]">→</span>
                      <span className="rounded-md bg-[var(--wp-color-vermilion-mist)] px-2 py-0.5 font-semibold text-[var(--wp-color-vermilion-deep)]">
                        {s.toTier} ({s.toYear})
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--wp-color-veil)] pt-2.5 text-xs tabular-nums">
                    <span className="truncate text-[var(--wp-color-slate)]">
                      {s.disciplineName}
                    </span>
                    <span className="shrink-0 font-display font-bold text-[var(--wp-color-ink)]">
                      {s.latestScore.toFixed(2)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Transparent Methodology Callout */}
      <aside className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 p-5 text-xs leading-relaxed text-[var(--wp-color-slate)]">
        <p className="font-semibold text-[var(--wp-color-ink)]">
          About WushuPath Rankings &amp; Rising Stars
        </p>
        <p className="mt-1">
          Every list on this page is generated strictly from verified public competition results
          (NSG, Pesta Sukan, and National Wushu Championships) using transparent, positive-only
          criteria — never subjective ratings. Because youth athletes compete across different
          difficulty tracks, use the Track filter to compare within International/Optional,
          Formulated/Duan, or Taiji routines. Need a name correction or privacy adjustment?{" "}
          <Link href="/privacy" className="font-semibold text-[var(--wp-color-jade)] hover:underline">
            Submit a request on our Privacy &amp; Corrections page →
          </Link>
        </p>
      </aside>
    </div>
  );
}

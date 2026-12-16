"use client";

import { useState } from "react";
import Link from "next/link";
import type { AthleteProfileDetail } from "@/lib/data";

export interface PortfolioLogItem {
  id: string;
  entryDate: string;
  title: string;
  disciplineName: string | null;
  readiness: string;
  notes: string | null;
  nanduNames: string[];
  authorName: string;
  isCoachNote: boolean;
}

function formatYearSpanLocal(years: number[]): string {
  const uniq = [...new Set(years)].sort((a, b) => a - b);
  if (uniq.length === 0) return "";
  if (uniq.length === 1) return String(uniq[0]);
  if (uniq[uniq.length - 1] - uniq[0] === uniq.length - 1) {
    return `${uniq[0]}–${uniq[uniq.length - 1]}`;
  }
  return uniq.join(", ");
}

export function PortfolioView({
  athlete,
  trainingLogs,
  coachNotes,
  hasPrivateAccess,
  generatedDate,
}: {
  athlete: AthleteProfileDetail;
  trainingLogs: PortfolioLogItem[];
  coachNotes: PortfolioLogItem[];
  hasPrivateAccess: boolean;
  generatedDate: string;
}) {
  const [docTitle, setDocTitle] = useState("DSA-Sec Wushu Portfolio");
  const [showAbc, setShowAbc] = useState(true);
  const [showBirthYear, setShowBirthYear] = useState(Boolean(athlete.cohortYear));
  const [includeTraining, setIncludeTraining] = useState(trainingLogs.length > 0);
  const [includeCoachNotes, setIncludeCoachNotes] = useState(coachNotes.length > 0);

  const medals = athlete.history.reduce(
    (acc, h) => (h.medal ? { ...acc, [h.medal]: acc[h.medal] + 1 } : acc),
    { gold: 0, silver: 0, bronze: 0 }
  );
  const competitionsCount = new Set(
    athlete.history.map((h) => h.competitionSlug)
  ).size;
  const bestOverall = athlete.personalBests[0]?.score ?? "—";
  const hasAnyAbc = athlete.history.some((h) => h.scoreA !== "—");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      {/* Non-printing controls toolbar */}
      <div className="no-print mb-6 rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={`/athletes/${athlete.handle}`}
              className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
            >
              ← Back to {athlete.fullName}&apos;s profile
            </Link>
            <h1 className="mt-1 text-lg font-extrabold text-[var(--wp-color-ink)]">
              DSA Portfolio &amp; PDF Export
            </h1>
            <p className="text-xs text-[var(--wp-color-slate)]">
              Customize sections below, then click{" "}
              <strong>Print / Save as PDF</strong> (choose &ldquo;Save as
              PDF&rdquo; in your browser print dialog for a crisp A4 PDF).
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[var(--wp-color-vermilion-deep)]"
          >
            Print / Save as PDF
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--wp-color-veil)] pt-4 text-xs">
          <label className="flex items-center gap-2 font-semibold text-[var(--wp-color-ink)]">
            <span>Heading:</span>
            <select
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="h-8 rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-xs font-medium outline-none focus:border-[var(--wp-color-vermilion)]"
            >
              <option value="DSA-Sec Wushu Portfolio">
                DSA-Sec Wushu Portfolio
              </option>
              <option value="DSA-JC Wushu Portfolio">
                DSA-JC Wushu Portfolio
              </option>
              <option value="Wushu Competition & Achievement Record">
                Wushu Competition &amp; Achievement Record
              </option>
            </select>
          </label>

          {hasAnyAbc ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--wp-color-ink)]">
              <input
                type="checkbox"
                checked={showAbc}
                onChange={(e) => setShowAbc(e.target.checked)}
                className="accent-[var(--wp-color-jade)]"
              />
              Show A/B/C scores
            </label>
          ) : null}

          {athlete.cohortYear ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--wp-color-ink)]">
              <input
                type="checkbox"
                checked={showBirthYear}
                onChange={(e) => setShowBirthYear(e.target.checked)}
                className="accent-[var(--wp-color-jade)]"
              />
              Show birth year
            </label>
          ) : null}

          {hasPrivateAccess && trainingLogs.length > 0 ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--wp-color-ink)]">
              <input
                type="checkbox"
                checked={includeTraining}
                onChange={(e) => setIncludeTraining(e.target.checked)}
                className="accent-[var(--wp-color-jade)]"
              />
              Include training milestones ({trainingLogs.length})
            </label>
          ) : null}

          {hasPrivateAccess && coachNotes.length > 0 ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--wp-color-ink)]">
              <input
                type="checkbox"
                checked={includeCoachNotes}
                onChange={(e) => setIncludeCoachNotes(e.target.checked)}
                className="accent-[var(--wp-color-jade)]"
              />
              Include shared coach notes ({coachNotes.length})
            </label>
          ) : null}
        </div>
      </div>

      {/* Printable A4 Portfolio Sheet */}
      <article className="rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-white p-6 shadow-[var(--wp-shadow-md)] sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Document Header */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--wp-color-ink)] pb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--wp-color-vermilion)]">
              {docTitle}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
              {athlete.fullName}
              {athlete.chineseName ? (
                <span className="ml-2.5 text-xl font-semibold text-[var(--wp-color-slate)]">
                  {athlete.chineseName}
                </span>
              ) : null}
            </h2>
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              <strong className="text-[var(--wp-color-ink)]">
                {athlete.schoolName}
              </strong>
              {showBirthYear && athlete.cohortYear
                ? ` · Born ${athlete.cohortYear}`
                : ""}
              {athlete.isNationalSquad ? " · Singapore National Squad" : ""}
            </p>
            {athlete.affiliations.length > 0 ? (
              <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
                Represented:{" "}
                {athlete.affiliations
                  .map(
                    (aff) =>
                      `${aff.name}${aff.years.length ? ` (${formatYearSpanLocal(aff.years)})` : ""}`
                  )
                  .join(" · ")}
              </p>
            ) : null}
            {athlete.bio ? (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--wp-color-ink)]">
                {athlete.bio}
              </p>
            ) : null}
          </div>

          <div className="shrink-0 text-right">
            <div className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--wp-color-vermilion)] font-display text-xs font-extrabold text-white">
                W
              </span>
              <span className="font-display text-sm font-extrabold text-[var(--wp-color-ink)]">
                WushuPath
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--wp-color-slate)]">
              Generated {generatedDate}
            </p>
            <p className="text-[11px] font-medium text-[var(--wp-color-jade)]">
              wushupath.com/athletes/{athlete.handle}
            </p>
          </div>
        </div>

        {/* Key Achievement Counters */}
        <dl className="mt-5 grid grid-cols-5 gap-2 rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/60 p-3.5 text-center tabular-nums">
          {[
            ["Competitions", String(competitionsCount), "text-[var(--wp-color-ink)]"],
            ["Events", String(athlete.history.length), "text-[var(--wp-color-ink)]"],
            ["Gold", String(medals.gold), "text-[var(--wp-color-gold)]"],
            [
              "Silver / Bronze",
              `${medals.silver} / ${medals.bronze}`,
              "text-[var(--wp-color-ink)]",
            ],
            ["Personal Best", bestOverall, "text-[var(--wp-color-vermilion)]"],
          ].map(([label, val, cls]) => (
            <div key={label}>
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-[var(--wp-color-slate)]">
                {label}
              </dt>
              <dd className={`mt-0.5 font-display text-lg font-extrabold ${cls}`}>
                {val}
              </dd>
            </div>
          ))}
        </dl>

        {/* Personal Bests & Discipline Pathway */}
        {athlete.personalBests.length > 0 ? (
          <section className="mt-6">
            <h3 className="border-b border-[var(--wp-color-veil)] pb-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--wp-color-ink)]">
              Personal Bests by Routine
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {athlete.personalBests.map((pb) => (
                <div
                  key={pb.discipline}
                  className="flex items-center justify-between rounded-lg border border-[var(--wp-color-veil)] px-3 py-2"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-bold text-[var(--wp-color-ink)]">
                      {pb.discipline}
                    </p>
                    <p className="truncate text-[10px] text-[var(--wp-color-slate)]">
                      {pb.competition} ({pb.year})
                    </p>
                  </div>
                  <span className="font-display text-sm font-extrabold tabular-nums text-[var(--wp-color-vermilion)]">
                    {pb.score}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Official Competition Record Table */}
        <section className="mt-6">
          <h3 className="border-b border-[var(--wp-color-veil)] pb-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--wp-color-ink)]">
            Verified Official Competition Record ({athlete.history.length})
          </h3>
          <div className="mt-2.5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--wp-color-veil)] text-[10px] uppercase tracking-wide text-[var(--wp-color-slate)]">
                  <th className="py-2 pr-2 font-semibold">Year</th>
                  <th className="py-2 pr-2 font-semibold">Competition</th>
                  <th className="py-2 pr-2 font-semibold">Event &amp; Division</th>
                  <th className="py-2 pr-2 font-semibold">Represented</th>
                  {showAbc && hasAnyAbc ? (
                    <th className="py-2 pr-2 text-right font-semibold">
                      A / B / C
                    </th>
                  ) : null}
                  <th className="py-2 pr-2 text-right font-semibold">Score</th>
                  <th className="py-2 text-right font-semibold">Placing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
                {athlete.history.map((h, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-2 font-semibold text-[var(--wp-color-ink)]">
                      {h.year}
                    </td>
                    <td className="py-2 pr-2 text-[var(--wp-color-ink)]">
                      {h.competitionName}
                    </td>
                    <td className="py-2 pr-2">
                      <span className="font-semibold text-[var(--wp-color-ink)]">
                        {h.eventName}
                      </span>
                      <span className="block text-[10px] text-[var(--wp-color-slate)]">
                        {h.division}
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-[var(--wp-color-slate)]">
                      {h.schoolName || athlete.schoolName}
                    </td>
                    {showAbc && hasAnyAbc ? (
                      <td className="whitespace-nowrap py-2 pr-2 text-right text-[11px] text-[var(--wp-color-slate)]">
                        {h.scoreA !== "—"
                          ? `${h.scoreA} / ${h.scoreB} / ${h.scoreC}`
                          : "—"}
                      </td>
                    ) : null}
                    <td className="py-2 pr-2 text-right font-display font-bold text-[var(--wp-color-ink)]">
                      {h.finalScore}
                    </td>
                    <td className="whitespace-nowrap py-2 text-right font-semibold">
                      {h.medal ? (
                        <span
                          className={
                            h.medal === "gold"
                              ? "text-[var(--wp-color-gold)]"
                              : h.medal === "silver"
                                ? "text-slate-600"
                                : "text-orange-800"
                          }
                        >
                          #{h.rank} ({h.medal.toUpperCase()})
                        </span>
                      ) : h.rank ? (
                        `#${h.rank}`
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Optional Training Milestones & Nandu */}
        {hasPrivateAccess && includeTraining && trainingLogs.length > 0 ? (
          <section className="mt-6">
            <h3 className="border-b border-[var(--wp-color-veil)] pb-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--wp-color-ink)]">
              Training Milestones &amp; Routine Readiness
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {trainingLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-lg border border-[var(--wp-color-veil)] px-3 py-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-[var(--wp-color-ink)]">
                      {log.title}
                      {log.disciplineName ? ` · ${log.disciplineName}` : ""}
                    </span>
                    <span className="shrink-0 text-[10px] capitalize text-[var(--wp-color-slate)]">
                      {log.readiness.replaceAll("_", " ")} · {log.entryDate}
                    </span>
                  </div>
                  {log.nanduNames.length > 0 ? (
                    <p className="mt-1 text-[11px] text-[var(--wp-color-jade)]">
                      Nandu: {log.nanduNames.join(" · ")}
                    </p>
                  ) : null}
                  {log.notes ? (
                    <p className="mt-1 text-[11px] text-[var(--wp-color-slate)]">
                      {log.notes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Optional Coach Notes */}
        {hasPrivateAccess && includeCoachNotes && coachNotes.length > 0 ? (
          <section className="mt-6">
            <h3 className="border-b border-[var(--wp-color-veil)] pb-1.5 font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--wp-color-ink)]">
              Coach Feedback &amp; Endorsement Notes
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {coachNotes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-lg border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-jade)] px-3 py-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-[var(--wp-color-ink)]">
                      {note.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--wp-color-slate)]">
                      {note.authorName} · {note.entryDate}
                    </span>
                  </div>
                  {note.notes ? (
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--wp-color-ink)]">
                      {note.notes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Verification Footer */}
        <div className="mt-8 border-t border-[var(--wp-color-veil)] pt-3 text-[10px] leading-relaxed text-[var(--wp-color-slate)]">
          Competition scores and rankings above are compiled from published
          official scorecards (MOE National School Games, SWDLDF Singapore
          National Wushu Championships, and SportSG Pesta Sukan) and cannot be
          edited by individual user accounts. Verify live records at{" "}
          <strong className="text-[var(--wp-color-ink)]">
            https://wushupath.com/athletes/{athlete.handle}
          </strong>
          .
        </div>
      </article>
    </div>
  );
}

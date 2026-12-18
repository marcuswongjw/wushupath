import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCompetitionDetail,
  matchesEventCategory,
  normalizeDivisionBucket,
  type EventCategoryFilter,
} from "@/lib/data";
import { getCompetitionRules, getEventRuleHint } from "@/lib/competition-rules";
import { AbcBreakdown, RankBadge, SourceBadge } from "@/components/ui";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const comp = await getCompetitionDetail(slug);
  if (!comp) return { title: "Competition not found — WushuPath" };
  return {
    title: `${comp.name} Results — WushuPath`,
    description: `Official scorecards and results for ${comp.name} (${comp.organiser}, ${comp.dateRange}). ${comp.eventCount} events · ${comp.totalEntries.toLocaleString()} entries.`,
  };
}

const GENDER_LABELS: Record<string, string> = {
  boys: "Boys",
  girls: "Girls",
  men: "Men",
  women: "Women",
  mixed: "Mixed / Group",
};

const CATEGORY_OPTIONS: Array<{ id: EventCategoryFilter; label: string }> = [
  { id: "barehand", label: "Barehand (Quanshu · 拳术)" },
  { id: "short_weapon", label: "Short Weapons (短器械)" },
  { id: "long_weapon", label: "Long Weapons (长器械)" },
  { id: "taiji", label: "Taiji (太极)" },
  { id: "group", label: "Group & Duilian (集体 / 对练)" },
];

const DIVISION_ORDER = [
  "Young Children",
  "Children",
  "Junior",
  "Senior (Primary)",
  "Teenage",
  "Youth",
  "Youth & Junior",
  "C Division",
  "B Division",
  "A Division",
  "Open",
  "Middle-Age",
  "Senior",
  "Elderly",
];

function buildFilterUrl(
  slug: string,
  params: { division?: string; gender?: string; category?: string; event?: string }
) {
  const qs = new URLSearchParams();
  if (params.division) qs.set("division", params.division);
  if (params.gender) qs.set("gender", params.gender);
  if (params.category) qs.set("category", params.category);
  if (params.event) qs.set("event", params.event);
  const str = qs.toString();
  return str ? `/competitions/${slug}?${str}` : `/competitions/${slug}`;
}

export default async function CompetitionScorecardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    event?: string;
    gender?: string;
    division?: string;
    category?: string;
  }>;
}) {
  const { slug } = await params;
  const { event: eventSlug, gender, division, category } = await searchParams;
  const comp = await getCompetitionDetail(slug, eventSlug, {
    gender: gender || undefined,
    division: division || undefined,
    category: category || undefined,
  });
  if (!comp) notFound();

  const isNsg = comp.organiser.toUpperCase().includes("MOE");
  const rules = getCompetitionRules(comp.slug, comp.year);

  // Available filter options from all events in this competition
  const availableDivisions = [
    ...new Set(comp.events.map((e) => normalizeDivisionBucket(e.division))),
  ].sort((a, b) => {
    const ia = DIVISION_ORDER.indexOf(a);
    const ib = DIVISION_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const availableGenders = [...new Set(comp.events.map((e) => e.gender))].sort(
    (a, b) =>
      ["boys", "girls", "men", "women", "mixed"].indexOf(a) -
      ["boys", "girls", "men", "women", "mixed"].indexOf(b)
  );

  const availableCategories = CATEGORY_OPTIONS.filter((opt) =>
    comp.events.some((e) => matchesEventCategory(e.name, opt.id))
  );

  const filteredEvents = comp.events.filter((e) => {
    if (gender && e.gender !== gender) return false;
    if (division && normalizeDivisionBucket(e.division) !== division)
      return false;
    if (
      category &&
      !matchesEventCategory(e.name, category as EventCategoryFilter)
    )
      return false;
    return true;
  });

  const event = comp.activeEvent;
  const eventHint = event
    ? getEventRuleHint(comp.slug, comp.year, event.name, event.division)
    : null;
  const hasAbc = Boolean(
    event?.results.some((r) => r.scoreA || r.scoreB || r.scoreC)
  );
  const importedLabel = comp.lastImportedAt
    ? new Date(comp.lastImportedAt).toLocaleDateString("en-SG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/competitions"
        className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
      >
        ← All competitions
      </Link>

      <header className="mt-4 flex flex-col gap-3 border-b border-[var(--wp-color-veil)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <SourceBadge
              status={comp.status}
              label={comp.sourceLabel ?? undefined}
            />
            {comp.sourceUrl ? (
              <a
                href={comp.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
              >
                Original source ↗
              </a>
            ) : null}
            {importedLabel ? (
              <span className="text-xs text-[var(--wp-color-slate)]">
                Imported {importedLabel}
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            {comp.name}
          </h1>
          {comp.chineseName ? (
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              {comp.chineseName}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-[var(--wp-color-slate)]">
            {comp.organiser} · {comp.dateRange}
            {comp.venue ? ` · ${comp.venue}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <p className="text-sm tabular-nums text-[var(--wp-color-slate)]">
            {comp.totalEntries.toLocaleString()} entries · {comp.eventCount}{" "}
            events
          </p>
          <Link
            href="/privacy#corrections"
            className="text-xs text-[var(--wp-color-slate)] underline-offset-2 hover:text-[var(--wp-color-ink)] hover:underline"
          >
            Report a score or name correction
          </Link>
        </div>
      </header>

      {/* Competition Rules & Age Group Reference */}
      {rules ? (
        <details className="mt-5 overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          <summary className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-sm font-bold text-[var(--wp-color-ink)] hover:bg-[var(--wp-color-canvas)]/60">
            <span>
              Rules, Age Groups &amp; Birth-Year Cutoffs ({comp.year})
            </span>
            <span className="text-xs font-semibold text-[var(--wp-color-jade)]">
              Show / hide details
            </span>
          </summary>
          <div className="space-y-4 border-t border-[var(--wp-color-veil)] px-5 py-4 text-xs leading-relaxed text-[var(--wp-color-slate)]">
            <p className="text-sm text-[var(--wp-color-ink)]">{rules.summary}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3.5">
                <p className="font-bold text-[var(--wp-color-ink)]">
                  Entry &amp; Event Limits
                </p>
                <p className="mt-1">{rules.entryLimit}</p>
                <p className="mt-2 font-bold text-[var(--wp-color-ink)]">
                  Scoring &amp; Awards
                </p>
                <p className="mt-1">{rules.scoringSystem}</p>
              </div>
              <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3.5">
                <p className="font-bold text-[var(--wp-color-ink)]">
                  Time Limits
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {rules.timeLimits.map((tl) => (
                    <li key={tl}>{tl}</li>
                  ))}
                </ul>
                {rules.attireNotes ? (
                  <>
                    <p className="mt-2 font-bold text-[var(--wp-color-ink)]">
                      Attire Notes
                    </p>
                    <p className="mt-1">{rules.attireNotes}</p>
                  </>
                ) : null}
              </div>
            </div>

            {/* Competitive Age Groups */}
            <div>
              <p className="font-bold text-[var(--wp-color-ink)]">
                {rules.traditionalAgeGroups
                  ? "Competitive Routines (Wubuquan, Duan & International) Age Groups"
                  : "Age Groups / Divisions"}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {rules.ageGroups.map((g) => (
                  <div
                    key={g.name}
                    className="rounded-lg border border-[var(--wp-color-veil)] bg-white p-2.5"
                  >
                    <p className="font-semibold text-[var(--wp-color-ink)]">
                      {g.name}{" "}
                      {g.chinese ? (
                        <span className="font-normal text-[var(--wp-color-slate)]">
                          {g.chinese}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 tabular-nums text-[var(--wp-color-vermilion)]">
                      {g.ages} · {g.birthYears}
                    </p>
                    {g.routines ? (
                      <p className="mt-0.5 text-[11px]">{g.routines}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            {/* Traditional Age Groups (Pesta Sukan) */}
            {rules.traditionalAgeGroups ? (
              <div>
                <p className="font-bold text-[var(--wp-color-ink)]">
                  Traditional Routines Age Groups (T1–T7)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {rules.traditionalAgeGroups.map((g) => (
                    <div
                      key={g.name}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white p-2.5"
                    >
                      <p className="font-semibold text-[var(--wp-color-ink)]">
                        {g.name}{" "}
                        {g.chinese ? (
                          <span className="font-normal text-[var(--wp-color-slate)]">
                            {g.chinese}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 tabular-nums text-[var(--wp-color-jade)]">
                        {g.ages} · {g.birthYears}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}

      {/* Division / Age Group, Gender & Event Type Filters */}
      {comp.events.length > 0 ? (
        <div className="mt-5 space-y-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-[var(--wp-color-slate)]">
                {isNsg ? "Division:" : "Age Group:"}
              </span>
              <Link
                href={buildFilterUrl(comp.slug, { gender, category })}
                scroll={false}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !division
                    ? "bg-[var(--wp-color-ink)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                All
              </Link>
              {availableDivisions.map((d) => (
                <Link
                  key={d}
                  href={buildFilterUrl(comp.slug, { division: d, gender, category })}
                  scroll={false}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    division === d
                      ? "bg-[var(--wp-color-ink)] text-white"
                      : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {d}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-[var(--wp-color-slate)]">
                Gender:
              </span>
              <Link
                href={buildFilterUrl(comp.slug, { division, category })}
                scroll={false}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !gender
                    ? "bg-[var(--wp-color-vermilion)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                All
              </Link>
              {availableGenders.map((g) => (
                <Link
                  key={g}
                  href={buildFilterUrl(comp.slug, { division, gender: g, category })}
                  scroll={false}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    gender === g
                      ? "bg-[var(--wp-color-vermilion)] text-white"
                      : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {GENDER_LABELS[g] ?? g}
                </Link>
              ))}
            </div>
          </div>

          {availableCategories.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--wp-color-veil)] pt-3">
              <span className="mr-1 text-xs font-semibold text-[var(--wp-color-slate)]">
                Event Type:
              </span>
              <Link
                href={buildFilterUrl(comp.slug, { division, gender })}
                scroll={false}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !category
                    ? "bg-[var(--wp-color-jade)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                }`}
              >
                All
              </Link>
              {availableCategories.map((opt) => (
                <Link
                  key={opt.id}
                  href={buildFilterUrl(comp.slug, {
                    division,
                    gender,
                    category: opt.id,
                  })}
                  scroll={false}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    category === opt.id
                      ? "bg-[var(--wp-color-jade)] text-white"
                      : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
                  }`}
                >
                  {opt.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!event ? (
        <div className="mt-6 rounded-[var(--wp-radius-lg)] border border-dashed border-[var(--wp-color-grey)] bg-[var(--wp-color-card)] p-10 text-center">
          <p className="font-semibold text-[var(--wp-color-ink)]">
            No events match this filter combination.
          </p>
          <Link
            href={`/competitions/${comp.slug}`}
            className="mt-3 inline-block text-xs font-semibold text-[var(--wp-color-jade)] underline"
          >
            Reset filters
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-[260px_1fr]">
          {/* Event picker */}
          <nav
            aria-label="Events"
            className="flex min-w-0 gap-2 overflow-x-auto pb-2 md:max-h-[75vh] md:flex-col md:overflow-y-auto md:overflow-x-visible md:pr-1"
          >
            <p className="hidden px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--wp-color-slate)] md:block">
              {filteredEvents.length} matching{" "}
              {filteredEvents.length === 1 ? "event" : "events"}
            </p>
            {filteredEvents.map((e) => {
              const active = e.slug === event.slug;
              return (
                <Link
                  key={e.slug}
                  href={buildFilterUrl(comp.slug, {
                    division,
                    gender,
                    category,
                    event: e.slug,
                  })}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? "border-[var(--wp-color-vermilion)] bg-[var(--wp-color-vermilion-mist)]/50 text-[var(--wp-color-ink)]"
                      : "border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-slate)] hover:border-[var(--wp-color-grey)]"
                  }`}
                >
                  <span className="block font-semibold">{e.name}</span>
                  <span className="block text-xs opacity-80">
                    {e.chineseName ? `${e.chineseName} · ` : ""}
                    {e.entryCount} entries
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Scorecard */}
          <section className="min-w-0 overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wp-color-veil)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
                  {event.name}
                </h2>
                <p className="text-xs text-[var(--wp-color-slate)]">
                  {event.division}
                  {event.scheduledDate ? ` · ${event.scheduledDate}` : ""}
                  {event.sessionLabel ? ` · ${event.sessionLabel}` : ""}
                </p>
                {eventHint ? (
                  <p className="mt-1.5 inline-block rounded-md bg-[var(--wp-color-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--wp-color-ink)]">
                    {eventHint}
                  </p>
                ) : null}
              </div>
              <span className="text-xs tabular-nums text-[var(--wp-color-slate)]">
                {event.results.length} entries
              </span>
            </div>

            {(() => {
              const scored = event.results
                .map((r) => (r.finalScore ? Number(r.finalScore) : NaN))
                .filter((n) => Number.isFinite(n))
                .sort((a, b) => b - a);
              if (scored.length < 3) return null;
              const goldScore = scored[0];
              const podiumCutoff = scored[2];
              const mid = Math.floor(scored.length / 2);
              const medianScore =
                scored.length % 2 === 0
                  ? (scored[mid - 1] + scored[mid]) / 2
                  : scored[mid];
              return (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/60 px-5 py-2.5 text-xs tabular-nums text-[var(--wp-color-slate)]">
                  <span className="font-semibold uppercase tracking-wider text-[11px]">
                    Event benchmarks:
                  </span>
                  <span>
                    Gold{" "}
                    <strong className="text-[var(--wp-color-gold)]">
                      {goldScore.toFixed(3)}
                    </strong>
                  </span>
                  <span>
                    Podium cutoff (3rd){" "}
                    <strong className="text-[var(--wp-color-jade)]">
                      {podiumCutoff.toFixed(3)}
                    </strong>
                  </span>
                  <span>
                    Median{" "}
                    <strong className="text-[var(--wp-color-ink)]">
                      {medianScore.toFixed(3)}
                    </strong>
                  </span>
                </div>
              );
            })()}

            {/* Desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-[var(--wp-color-canvas)] text-left text-xs text-[var(--wp-color-slate)]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Rank</th>
                  <th className="py-2.5 font-medium">Athlete</th>
                  <th className="py-2.5 font-medium">Club / School</th>
                  {hasAbc ? (
                    <>
                      <th className="py-2.5 text-right font-medium">A</th>
                      <th className="py-2.5 text-right font-medium">B</th>
                      <th className="py-2.5 text-right font-medium">C</th>
                      <th className="py-2.5 text-right font-medium">Ded.</th>
                    </>
                  ) : (
                    <th className="py-2.5 text-right font-medium">Start #</th>
                  )}
                  <th className="px-5 py-2.5 text-right font-medium">Final</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {event.results.map((r) => (
                  <tr
                    key={r.id}
                    className="border-t border-[var(--wp-color-veil)] hover:bg-[var(--wp-color-canvas)]/60"
                  >
                    <td className="px-5 py-3">
                      {r.rank ? (
                        <RankBadge rank={r.rank} medal={r.medal} />
                      ) : (
                        <span className="text-xs text-[var(--wp-color-slate)]">
                          —
                        </span>
                      )}
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/athletes/${r.athleteHandle}`}
                        className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                      >
                        {r.athleteName}
                      </Link>
                      {r.chineseName ? (
                        <span className="ml-1.5 text-xs text-[var(--wp-color-slate)]">
                          {r.chineseName}
                        </span>
                      ) : null}
                    </td>
                    <td
                      className="py-3 text-[var(--wp-color-slate)]"
                      title={r.schoolName}
                    >
                      {r.schoolSlug ? (
                        <Link
                          href={`/clubs/${r.schoolSlug}`}
                          className="hover:text-[var(--wp-color-jade)] hover:underline"
                        >
                          {r.schoolShort}
                        </Link>
                      ) : (
                        r.schoolShort
                      )}
                    </td>
                    {hasAbc ? (
                      <>
                        <td className="py-3 text-right">{r.scoreA ?? "—"}</td>
                        <td className="py-3 text-right">{r.scoreB ?? "—"}</td>
                        <td className="py-3 text-right">{r.scoreC ?? "—"}</td>
                        <td
                          className={`py-3 text-right ${
                            r.deduction && r.deduction !== "0.000"
                              ? "text-[var(--wp-color-error)]"
                              : "text-[var(--wp-color-grey)]"
                          }`}
                        >
                          {r.deduction && r.deduction !== "0.000"
                            ? `−${r.deduction}`
                            : "—"}
                        </td>
                      </>
                    ) : (
                      <td className="py-3 text-right text-[var(--wp-color-slate)]">
                        {r.startOrder ?? "—"}
                      </td>
                    )}
                    <td className="px-5 py-3 text-right font-display text-base font-bold text-[var(--wp-color-ink)]">
                      {r.finalScore ?? (r.status === "dns" ? "DNS" : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-[var(--wp-color-veil)] md:hidden">
              {event.results.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                  {r.rank ? (
                    <RankBadge rank={r.rank} medal={r.medal} />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center text-xs text-[var(--wp-color-slate)]">
                      —
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/athletes/${r.athleteHandle}`}
                      className="block truncate font-semibold text-[var(--wp-color-ink)]"
                    >
                      {r.athleteName}
                    </Link>
                    {r.schoolSlug ? (
                      <Link
                        href={`/clubs/${r.schoolSlug}`}
                        className="block truncate text-xs text-[var(--wp-color-slate)] hover:underline"
                      >
                        {r.schoolName}
                      </Link>
                    ) : (
                      <p className="truncate text-xs text-[var(--wp-color-slate)]">
                        {r.schoolName}
                      </p>
                    )}
                    {r.scoreA && r.scoreB && r.scoreC ? (
                      <AbcBreakdown a={r.scoreA} b={r.scoreB} c={r.scoreC} />
                    ) : null}
                  </div>
                  <span className="font-display text-lg font-bold tabular-nums text-[var(--wp-color-ink)]">
                    {r.finalScore ?? "DNS"}
                  </span>
                </li>
              ))}
            </ul>

            <p className="border-t border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-5 py-3 text-xs text-[var(--wp-color-slate)]">
              {hasAbc
                ? "A = quality of movement (max 5.000) · B = overall performance (max 3.000) · C = difficulty / Nandu (max 2.000)."
                : "Final scores imported directly from the official competition result sheet."}{" "}
              <Link
                href="/guide"
                className="font-semibold text-[var(--wp-color-jade)] underline"
              >
                Wushu guide
              </Link>
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

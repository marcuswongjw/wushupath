import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompetitionDetail } from "@/lib/data";
import { AbcBreakdown, RankBadge, SourceBadge } from "@/components/ui";

export const revalidate = 60;

export default async function CompetitionScorecardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ event?: string }>;
}) {
  const { slug } = await params;
  const { event: eventSlug } = await searchParams;
  const comp = await getCompetitionDetail(slug, eventSlug);
  if (!comp) notFound();

  const event = comp.activeEvent;
  const hasAbc = Boolean(
    event?.results.some((r) => r.scoreA || r.scoreB || r.scoreC)
  );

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
          <SourceBadge
            status={comp.status}
            label={comp.sourceLabel ?? undefined}
          />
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
        <p className="text-sm tabular-nums text-[var(--wp-color-slate)]">
          {comp.totalEntries.toLocaleString()} entries · {comp.eventCount}{" "}
          events
        </p>
      </header>

      {!event ? (
        <div className="mt-8 rounded-[var(--wp-radius-lg)] border border-dashed border-[var(--wp-color-grey)] bg-[var(--wp-color-card)] p-10 text-center">
          <p className="font-semibold text-[var(--wp-color-ink)]">
            No event scorecards published yet for this competition.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-[260px_1fr]">
          {/* Event picker (scrollable sidebar for 87+ events) */}
          <nav
            aria-label="Events"
            className="flex gap-2 overflow-x-auto pb-2 md:max-h-[75vh] md:flex-col md:overflow-y-auto md:overflow-x-visible md:pr-1"
          >
            {comp.events.map((e) => {
              const active = e.slug === event.slug;
              return (
                <Link
                  key={e.slug}
                  href={`/competitions/${comp.slug}?event=${e.slug}`}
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
          <section className="overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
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
              </div>
              <span className="text-xs tabular-nums text-[var(--wp-color-slate)]">
                {event.results.length} entries
              </span>
            </div>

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
                      {r.schoolShort}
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
                    <p className="truncate text-xs text-[var(--wp-color-slate)]">
                      {r.schoolName}
                    </p>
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
                href="/how-scoring-works"
                className="font-semibold text-[var(--wp-color-jade)] underline"
              >
                How scoring works
              </Link>
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

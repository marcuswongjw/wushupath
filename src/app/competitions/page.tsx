import Link from "next/link";
import { getCompetitions } from "@/lib/data";
import { SourceBadge } from "@/components/ui";

export const metadata = { title: "Competition results — WushuPath" };
export const revalidate = 60;

export default async function CompetitionsPage() {
  const competitions = await getCompetitions();
  const years = [...new Set(competitions.map((c) => c.year))].sort(
    (a, b) => b - a
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Results · 比赛成绩
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Competitions
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Results are imported from published NSG and SWDLDF result sheets and
        reviewed before they appear. For official decisions, refer to the
        organiser.
      </p>
      {years.map((y) => (
        <section key={y} className="mt-8">
          <h2 className="font-display text-lg font-bold text-[var(--wp-color-ink)]">
            {y}
          </h2>
          <div className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]">
            {competitions
              .filter((c) => c.year === y)
              .map((c) => (
                <Link
                  key={c.slug}
                  href={`/competitions/${c.slug}`}
                  className="flex flex-col gap-2 p-4 hover:bg-[var(--wp-color-canvas)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-[var(--wp-color-ink)]">
                      {c.name}
                    </p>
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      {c.chineseName ? `${c.chineseName} · ` : ""}
                      {c.organiser} · {c.dateRange}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs tabular-nums text-[var(--wp-color-slate)]">
                      {c.totalEntries.toLocaleString()} results · {c.eventCount}{" "}
                      events
                    </span>
                    <SourceBadge status={c.status} />
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

import Link from "next/link";
import { getPublicPlatformStats } from "@/lib/data";

export const metadata = {
  title: "Singapore Wushu Stats & Coverage — WushuPath",
  description:
    "Live totals across imported Singapore Wushu competitions (NSG, Pesta Sukan, National Championships), top schools & clubs, and event coverage.",
};
export const revalidate = 60;

export default async function PublicStatsPage() {
  const { totals, competitions, topClubs } = await getPublicPlatformStats();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Community Statistics · 数据总览
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Singapore Wushu Coverage &amp; Stats
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Live totals from imported official scorecards across National School
        Games (NSG), Pesta Sukan, and the Singapore National Wushu
        Championships.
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

      {/* Competition Coverage */}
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

      {/* Top Schools & Clubs */}
      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Top 15 Schools &amp; Clubs by Participation
          </h2>
          <Link
            href="/clubs"
            className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
          >
            All schools &amp; clubs →
          </Link>
        </div>

        <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                <th className="px-4 py-2.5 font-medium">School / Club</th>
                <th className="py-2.5 text-right font-medium">Entries</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  All-Time Medals (G / S / B)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
              {topClubs.map((cl) => (
                <tr key={cl.slug} className="hover:bg-[var(--wp-color-canvas)]/50">
                  <td className="px-4 py-3 font-semibold text-[var(--wp-color-ink)]">
                    <Link
                      href={`/clubs/${cl.slug}`}
                      className="hover:text-[var(--wp-color-vermilion)] hover:underline"
                    >
                      {cl.name}
                    </Link>
                  </td>
                  <td className="py-3 text-right text-xs font-semibold text-[var(--wp-color-ink)]">
                    {cl.resultCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <span className="font-semibold text-[var(--wp-color-gold)]">
                      {cl.gold}G
                    </span>{" "}
                    ·{" "}
                    <span className="font-semibold text-slate-600">
                      {cl.silver}S
                    </span>{" "}
                    ·{" "}
                    <span className="font-semibold text-orange-800">
                      {cl.bronze}B
                    </span>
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

import Link from "next/link";

export interface AdminSiteStatsData {
  totals: {
    competitions: number;
    events: number;
    results: number;
    athletes: number;
    clubs: number;
    disciplines: number;
    users: number;
    claimedAthletes: number;
    approvedParentLinks: number;
    coachSquadLinks: number;
    logbookEntries: number;
    claimsPending: number;
    claimsApproved: number;
    claimsRejected: number;
    correctionsOpen: number;
    correctionsResolved: number;
  };
  growth: {
    users7d: number;
    users30d: number;
    claims7d: number;
    claims30d: number;
    logbooks7d: number;
    logbooks30d: number;
    corrections30d: number;
  };
  usersByRole: Array<{ role: string; count: number }>;
  competitions: Array<{
    slug: string;
    name: string;
    year: number;
    status: string;
    eventCount: number;
    resultCount: number;
    athleteCount: number;
  }>;
  topClubs: Array<{
    slug: string;
    name: string;
    resultCount: number;
    athleteCount: number;
    gold: number;
    silver: number;
    bronze: number;
  }>;
}

export function AdminSiteStats({ data }: { data: AdminSiteStatsData }) {
  const { totals, growth, usersByRole, competitions, topClubs } = data;

  return (
    <div className="mt-6 space-y-8">
      {/* Database & Content Totals */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Public Database Totals
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Competitions", totals.competitions],
            ["Events", totals.events],
            ["Results", totals.results],
            ["Athletes", totals.athletes],
            ["Schools & Clubs", totals.clubs],
            ["Disciplines", totals.disciplines],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
            >
              <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                {Number(val).toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Community & Workspace Engagement + Recent Growth */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Community &amp; Workspaces
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Registered users", totals.users],
              ["Claimed athletes", totals.claimedAthletes],
              ["Parent links", totals.approvedParentLinks],
              ["Coach squad links", totals.coachSquadLinks],
              ["Logbook entries", totals.logbookEntries],
              [
                "Claims (P/A/R)",
                `${totals.claimsPending}/${totals.claimsApproved}/${totals.claimsRejected}`,
              ],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="rounded-lg bg-[var(--wp-color-canvas)] p-3"
              >
                <dt className="text-[11px] text-[var(--wp-color-slate)]">
                  {label}
                </dt>
                <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                  {typeof val === "number" ? val.toLocaleString() : val}
                </dd>
              </div>
            ))}
          </dl>

          {usersByRole.length > 0 ? (
            <div className="mt-4 border-t border-[var(--wp-color-veil)] pt-3">
              <p className="text-xs font-semibold text-[var(--wp-color-slate)]">
                Users by role
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {usersByRole.map((r) => (
                  <span
                    key={r.role}
                    className="rounded-full bg-[var(--wp-color-canvas)] px-3 py-1 text-xs font-semibold capitalize text-[var(--wp-color-ink)] tabular-nums"
                  >
                    {r.role}: {r.count}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Recent Activity (7d / 30d)
          </h2>
          <dl className="mt-3 divide-y divide-[var(--wp-color-veil)] text-sm">
            {[
              ["New user signups", growth.users7d, growth.users30d],
              ["New profile claims", growth.claims7d, growth.claims30d],
              ["New logbook entries", growth.logbooks7d, growth.logbooks30d],
            ].map(([label, d7, d30]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between py-3"
              >
                <dt className="text-xs font-medium text-[var(--wp-color-ink)]">
                  {label}
                </dt>
                <dd className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="rounded bg-[var(--wp-color-jade-mist)] px-2 py-0.5 font-semibold text-[var(--wp-color-jade-deep)]">
                    +{d7} (7d)
                  </span>
                  <span className="font-semibold text-[var(--wp-color-slate)]">
                    +{d30} (30d)
                  </span>
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between py-3">
              <dt className="text-xs font-medium text-[var(--wp-color-ink)]">
                Correction requests (30d)
              </dt>
              <dd className="text-xs font-semibold tabular-nums text-[var(--wp-color-slate)]">
                +{growth.corrections30d} ({totals.correctionsOpen} open ·{" "}
                {totals.correctionsResolved} resolved)
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Competition Coverage Breakdown */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Competition Coverage ({competitions.length})
        </h2>
        <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                <th className="px-4 py-2.5 font-medium">Competition</th>
                <th className="py-2.5 font-medium">Status</th>
                <th className="py-2.5 text-right font-medium">Events</th>
                <th className="py-2.5 text-right font-medium">Athletes</th>
                <th className="px-4 py-2.5 text-right font-medium">Results</th>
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
                  <td className="py-3 text-xs capitalize text-[var(--wp-color-slate)]">
                    {c.status}
                  </td>
                  <td className="py-3 text-right text-xs">
                    {c.eventCount.toLocaleString()}
                  </td>
                  <td className="py-3 text-right text-xs">
                    {c.athleteCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-display font-bold text-[var(--wp-color-ink)]">
                    {c.resultCount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top Schools & Clubs by Volume */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Top 10 Schools &amp; Clubs by Entries
        </h2>
        <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                <th className="px-4 py-2.5 font-medium">School / Club</th>
                <th className="py-2.5 text-right font-medium">Athletes</th>
                <th className="py-2.5 text-right font-medium">Results</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Medals (G/S/B)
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
                  <td className="py-3 text-right text-xs">
                    {cl.athleteCount.toLocaleString()}
                  </td>
                  <td className="py-3 text-right text-xs font-semibold">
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
